'use client'
import {createContext,useContext,useState,useLayoutEffect} from 'react'
export const Navigation=createContext<{state:Record<string,any>,push:()=>void}>({state:{},push:()=>{}})
export function useView<T>(key:string,initial:T|(()=>T),step=false){
 const nav=useContext(Navigation)
 const [value,set]=useState<T>(()=>key in nav.state?nav.state[key]:typeof initial==='function'?(initial as ()=>T)():initial)
 useLayoutEffect(()=>{nav.state[key]=value},[nav.state,key,value])
 return [value,(next:T)=>{if(step&&next!==value)nav.push();set(next)}] as const
}
