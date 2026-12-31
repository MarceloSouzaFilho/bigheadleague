import {get,put,BlobPreconditionFailedError} from '@vercel/blob'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {validateCatalog} from '../public/catalog.js'

const file='roster/current.json'
// A versão de uma resposta comprimida é fraca e o Blob a rejeita no ifMatch.
const privateFile={access:'private',useCache:false,headers:{'accept-encoding':'identity'}}
export const version=text=>'"'+createHash('sha256').update(text).digest('hex')+'"'
export async function validate(data){
  const components=JSON.parse(await readFile('public/components.json','utf8'))
  validateCatalog(data,components)
}
export const storage={
  async read(){
    const item=await get(file,privateFile)
    const text=item?await new Response(item.stream).text():await readFile('public/characters.json','utf8')
    const record=JSON.parse(text)
    const data=item?record.current:record
    await validate(data)
    return {data,etag:item?.blob.etag}
  },
  async save(previous,next){
    const options={access:'private',addRandomSuffix:false,contentType:'application/json'}
    try{
      // Mantém uma cópia privada e impede que duas abas sobrescrevam a mesma versão.
      await put(file,JSON.stringify({current:next,previous:previous.data}),{...options,allowOverwrite:Boolean(previous.etag),
        ...(previous.etag?{ifMatch:previous.etag}:{})})
      return true
    }catch(e){
      if(e instanceof BlobPreconditionFailedError)return false
      if(!previous.etag && await get(file,privateFile))return false
      throw e
    }
  }
}
