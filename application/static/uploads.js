/* Send file bytes directly; JSON is reserved for upload metadata. */
window.OryviaUploads={async upload(file,onProgress=()=>{}){
  const created=await api('/api/uploads/init',{name:file.name,size:file.size});
  const upload_id=created.upload_id;
  try{
    const chunkSize=4*1024*1024;
    for(let offset=0;offset<file.size;offset+=chunkSize){
      const chunk=file.slice(offset,offset+chunkSize);
      const query=new URLSearchParams({upload_id,offset});
      let response;
      try{
        response=await fetch('/api/uploads/chunk?'+query,{method:'POST',
          headers:{'Content-Type':'application/octet-stream','X-Workstation-Token':S.token},body:chunk});
      }catch(error){
        throw Object.assign(new Error('The local workstation stopped responding during upload.',{cause:error}),{code:'network_error'});
      }
      const result=await response.json().catch(()=>({}));
      if(!response.ok||!Number.isSafeInteger(result?.received)){
        throw Object.assign(new Error(result?.error||'The workstation did not confirm the uploaded bytes.'),
          {code:result?.code,details:result?.diagnostic,status:response.status});
      }
      onProgress(result.received,file.size);
    }
    const result=await api('/api/uploads/finish',{upload_id});
    return {name:file.name,upload_id,size:result.size,sha256:result.sha256};
  }catch(error){
    await api('/api/uploads/abort',{upload_id}).catch(()=>{});
    throw error;
  }
}};
