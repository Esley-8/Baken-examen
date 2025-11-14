const http = require('http');

function get(path){
  return new Promise((resolve,reject)=>{
    http.get({host:'127.0.0.1',port:16468,path},res=>{
      let d='';
      res.on('data',c=>d+=c);
      res.on('end',()=>resolve({status:res.statusCode,body:d}));
    }).on('error',e=>reject(e));
  });
}

(async()=>{
  try{
    const s = await get('/status');
    console.log('/status',s.status,s.body);
  }catch(e){
    console.error('/status ERR',e.message);
  }

  try{
    const l = await get('/libros');
    console.log('/libros',l.status,l.body);
  }catch(e){
    console.error('/libros ERR',e.message);
  }
})();