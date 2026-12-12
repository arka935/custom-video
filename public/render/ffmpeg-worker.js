
const CORE_URL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js";

const FFMessageType = {
 LOAD:"LOAD", EXEC:"EXEC", WRITE_FILE:"WRITE_FILE",
 READ_FILE:"READ_FILE", DELETE_FILE:"DELETE_FILE",
 RENAME:"RENAME", CREATE_DIR:"CREATE_DIR",
 LIST_DIR:"LIST_DIR", DELETE_DIR:"DELETE_DIR",
 ERROR:"ERROR", MOUNT:"MOUNT", UNMOUNT:"UNMOUNT",
 LOG:"LOG", PROGRESS:"PROGRESS"
};

const ERROR_UNKNOWN_MESSAGE_TYPE = new Error("unknown message type");
const ERROR_NOT_LOADED = new Error("ffmpeg is not loaded");
const ERROR_IMPORT_FAILURE = new Error("failed to import ffmpeg-core.js");

let ffmpeg;

async function load({coreURL,wasmURL,workerURL}){
 const first=!ffmpeg;
 coreURL=coreURL||CORE_URL;

 try{
  importScripts(coreURL);
 }catch(e){
  self.createFFmpegCore=(await import(coreURL)).default;
  if(!self.createFFmpegCore)throw ERROR_IMPORT_FAILURE;
 }

 const actualWasm=wasmURL||coreURL.replace(/.js$/,".wasm");
 const actualWorker=workerURL||coreURL.replace(/.js$/,".worker.js");

 ffmpeg=await self.createFFmpegCore({
  mainScriptUrlOrBlob:
   `${coreURL}#${btoa(JSON.stringify({
    wasmURL:actualWasm,
    workerURL:actualWorker
   }))}`
 });

 ffmpeg.setLogger(data=>{
  self.postMessage({type:FFMessageType.LOG,data});
 });

 ffmpeg.setProgress(data=>{
  self.postMessage({type:FFMessageType.PROGRESS,data});
 });

 return first;
}

function exec({args,timeout=-1}){
 ffmpeg.setTimeout(timeout);
 ffmpeg.exec(...args);
 const result=ffmpeg.ret;
 ffmpeg.reset();
 return result;
}

function writeFile({path,data}){
 ffmpeg.FS.writeFile(path,data);
 return true;
}

function readFile({path,encoding}){
 return ffmpeg.FS.readFile(path,{encoding});
}

function deleteFile({path}){
 ffmpeg.FS.unlink(path);
 return true;
}

function rename({oldPath,newPath}){
 ffmpeg.FS.rename(oldPath,newPath);
 return true;
}

function createDir({path}){
 ffmpeg.FS.mkdir(path);
 return true;
}

function listDir({path}){
 return ffmpeg.FS.readdir(path).map(name=>{
  const stat=ffmpeg.FS.stat(`${path}/${name}`);
  return {name,isDir:ffmpeg.FS.isDir(stat.mode)};
 });
}

function deleteDir({path}){
 ffmpeg.FS.rmdir(path);
 return true;
}

function mount({fsType,options,mountPoint}){
 const fs=ffmpeg.FS.filesystems[fsType];
 if(!fs)return false;
 ffmpeg.FS.mount(fs,options,mountPoint);
 return true;
}

function unmount({mountPoint}){
 ffmpeg.FS.unmount(mountPoint);
 return true;
}

self.onmessage=async({data:{id,type,data}})=>{
 let result;
 try{
  if(type!==FFMessageType.LOAD&&!ffmpeg)
   throw ERROR_NOT_LOADED;

  switch(type){
   case "LOAD":result=await load(data);break;
   case "EXEC":result=exec(data);break;
   case "WRITE_FILE":result=writeFile(data);break;
   case "READ_FILE":result=readFile(data);break;
   case "DELETE_FILE":result=deleteFile(data);break;
   case "RENAME":result=rename(data);break;
   case "CREATE_DIR":result=createDir(data);break;
   case "LIST_DIR":result=listDir(data);break;
   case "DELETE_DIR":result=deleteDir(data);break;
   case "MOUNT":result=mount(data);break;
   case "UNMOUNT":result=unmount(data);break;
   default:throw ERROR_UNKNOWN_MESSAGE_TYPE;
  }

  const transfers=[];
  if(result instanceof Uint8Array)transfers.push(result.buffer);

  self.postMessage({id,type,data:result},transfers);
 }catch(error){
  self.postMessage({
   id,
   type:FFMessageType.ERROR,
   data:error.message||String(error)
  });
 }
};
