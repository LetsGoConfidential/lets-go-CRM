"""Stream a private, owner-authorized backup into a fresh staging directory.
Only the existing Site host receives the dispatch credential. No Google credentials are used here.
"""
import base64, datetime, getpass, hashlib, hmac, json, os, pathlib, ssl, sys, time, urllib.request, zipfile
from urllib.parse import urlparse
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None
def signing(token):
    return hmac.digest(token.encode(), b'LGD V505 private Drive transfer v1', 'sha256')
def main():
    os.umask(0o077)
    mode,origin,folder,out=sys.argv[1:]
    if not origin.startswith('https://') or not urlparse(origin).hostname.endswith('.chatgpt.site') or urlparse(origin).path:
        raise ValueError('Expected the exact private site origin')
    token=getpass.getpass('Site service input: ')
    if not token: raise ValueError('Missing site credential')
    key=signing(token)
    if mode=='provision':
        print(base64.b64encode(key).decode())
        return
    opener=urllib.request.build_opener(NoRedirect,urllib.request.HTTPSHandler(context=ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE'))))
    def call(op,**args):
        raw=json.dumps(dict(op=op,folder=folder,**args)).encode()
        at=str(int(time.time()))
        sig=hmac.new(key,at.encode()+b'\n'+raw,'sha256').hexdigest()
        headers={'Content-Type':'application/json','OAI-Sites-Authorization':'Bearer '+token,'X-Archive-Time':at,'X-Archive-Signature':sig}
        req=urllib.request.Request(origin+'/backup-transfer',data=raw,headers=headers)
        return opener.open(req,timeout=110)
    root=pathlib.Path(out)
    if mode=='receipt':
        state=json.loads((root/'manifest.json').read_text())
        with call('receipt',stamp=state['stamp'],count=len(state['files'])) as r:
            print(json.load(r)['at'])
        return
    if mode!='prepare': raise ValueError('Unexpected operation')
    root.mkdir(mode=0o700,exist_ok=False)
    with call('prepare') as r:
        source=json.load(r)
    stamp=source['at'].replace(':','')
    staged=[]
    for i,f in enumerate(source['files']):
        if f['name'] in ['.','..'] or '/' in f['name'] or '/' in f['group']: raise ValueError('Unsafe archive path')
        path=root/str(i)
        size=0
        with call('read',path=f['path'],etag=f['etag']) as r,path.open('xb') as dest:
            while block:=r.read(1024*1024):
                size+=len(block)
                dest.write(block)
        if size!=f['size']: raise IOError('Truncated backup')
        if f['name']=='Live.json':
            data=json.loads(path.read_bytes())
            if data['missing'] or data['at']!=source['at'] or len(data['data'])!=source['records']:raise ValueError('Incomplete data')
        staged.append((path,f))
    if not any(f['name']=='Live.json' for _,f in staged):raise ValueError('Missing snapshot')
    # Keep individual binary uploads immutable. A new archive captures each run's records.
    outputs=[]
    def save_output(path,group,name):
        with path.open('rb') as handle:
            digest=hashlib.file_digest(handle,'sha256').hexdigest()
        outputs.append(dict(path=str(path.resolve()),name=name,group=group,size=path.stat().st_size,sha256=digest))
    name='Workspace-'+stamp+'-IST.zip'
    output=root/name
    with zipfile.ZipFile(output,'x',zipfile.ZIP_DEFLATED,allowZip64=True) as z:
        for path,f in staged:
            if f['path'].startswith('private-system/archive/'):
                z.write(path,f['group']+'/'+f['name'])
            else:
                save_output(path,f['group'],f['name'])
        z.writestr('Inventory.json',json.dumps(source,ensure_ascii=False))
    with zipfile.ZipFile(output) as z:
        if z.testzip() is not None: raise ValueError('ZIP integrity failure')
    save_output(output,'01 Workspace snapshots',name)
    summary=dict(stamp=source['stamp'],at=source['at'],records=source['records'],objects=len(staged),files=outputs)
    (root/'manifest.json').write_text(json.dumps(summary))
    print(json.dumps(dict(at=source['at'],records=source['records'],objects=len(staged),uploads=len(outputs),total=sum(o['size'] for o in outputs))))
if __name__=='__main__':main()
