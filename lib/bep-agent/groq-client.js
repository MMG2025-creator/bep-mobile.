"use strict";
const {GeminiDiagnosticError,sanitizeProviderMessage}=require("./gemini-client");
class GroqClient{
 constructor({apiKey,model="openai/gpt-oss-20b",timeoutMs=30000}){
  if(!apiKey)throw new Error("Groq agent API key is missing");
  this.apiKey=apiKey;this.model=model;this.timeoutMs=timeoutMs;
 }
 async generateJson({system,prompt,maxOutputTokens=1800,jsonSchema}){
  if(!jsonSchema||typeof jsonSchema!=='object'||!jsonSchema.schema||typeof jsonSchema.name!=='string')throw new TypeError('Groq structured output schema is required');
  const startedAt=Date.now();
  const requestMetrics={systemChars:String(system||"").length,promptChars:String(prompt||"").length,totalInputChars:String(system||"").length+String(prompt||"").length,requestedMaxOutputTokens:Number(maxOutputTokens)||1800};
  let response;
  try{
   response=await fetch("https://api.groq.com/openai/v1/chat/completions",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(this.timeoutMs),
    headers:{"content-type":"application/json","authorization":"Bearer "+this.apiKey},
    body:JSON.stringify({model:this.model,messages:[{role:"system",content:String(system||"")},{role:"user",content:String(prompt||"")}],temperature:0.1,max_tokens:maxOutputTokens,response_format:{type:"json_schema",json_schema:{name:jsonSchema.name,strict:true,schema:jsonSchema.schema}}})
   });
  }catch(error){
   const timeout=error?.name==="TimeoutError"||error?.name==="AbortError";
   throw new GeminiDiagnosticError(timeout?"GROQ_TIMEOUT":"GROQ_NETWORK_ERROR",timeout?"Le délai maximal de connexion à Groq est dépassé.":"La connexion réseau à Groq a échoué.",{retryable:true,cause:error});
  }
  const rateLimits={};
  for(const key of ["retry-after","x-ratelimit-limit-requests","x-ratelimit-remaining-requests","x-ratelimit-reset-requests","x-ratelimit-limit-tokens","x-ratelimit-remaining-tokens","x-ratelimit-reset-tokens"]){const value=response.headers?.get?.(key);if(value!==null&&value!==undefined)rateLimits[key]=String(value).slice(0,80)}
  let data={};
  try{
   const raw=await response.text();
   if(raw){try{data=JSON.parse(raw)}catch(error){if(response.ok)throw new GeminiDiagnosticError("GROQ_INVALID_RESPONSE","Groq a retourné un corps JSON invalide.",{httpStatus:response.status,cause:error})}}
  }catch(error){if(error instanceof GeminiDiagnosticError)throw error;throw new GeminiDiagnosticError("GROQ_INVALID_RESPONSE","La réponse de Groq n'a pas pu être lue.",{httpStatus:response.status,cause:error})}
  if(!response.ok){
   const providerError=data.error||{};
   const providerMessage=sanitizeProviderMessage(providerError.message,this.apiKey)||null;
   const providerCode=typeof providerError.code==="string"?providerError.code:null;
   const providerStatus=typeof providerError.type==="string"?providerError.type:null;
   const providerParam=typeof providerError.param==="string"?sanitizeProviderMessage(providerError.param,this.apiKey).slice(0,100)||null:null;
   const failedGeneration=providerError.failed_generation??data.failed_generation??null;
   const failedGenerationText=typeof failedGeneration==="string"?failedGeneration:failedGeneration&&typeof failedGeneration==="object"?JSON.stringify(failedGeneration):"";
   const providerFailedGeneration=sanitizeProviderMessage(failedGenerationText,this.apiKey,1200)||null;
   const status=response.status;
   const quota=status===429||/rate_limit|quota/i.test(String(providerCode||providerStatus||""));
   const detail="Groq HTTP "+status+
    (providerCode?" | code="+sanitizeProviderMessage(providerCode,this.apiKey):"")+
    (providerStatus?" | type="+sanitizeProviderMessage(providerStatus,this.apiKey):"")+
    (providerMessage?" | detail="+providerMessage:"");
   throw new GeminiDiagnosticError(quota?"GROQ_QUOTA_EXCEEDED":"GROQ_HTTP_ERROR",detail,{httpStatus:status,providerCode,providerStatus,providerMessage,providerParam,providerFailedGeneration,retryable:quota||status>=500});
  }
  const content=data.choices?.[0]?.message?.content;
  if(typeof content!=="string"||!content.trim())throw new GeminiDiagnosticError("GROQ_EMPTY_RESPONSE","Groq a répondu sans contenu exploitable.",{httpStatus:response.status});
  try{
   const value=JSON.parse(content),rawUsage=data.usage||{};
   const usage={...rawUsage,prompt_tokens:Number(rawUsage.prompt_tokens??rawUsage.input_tokens??0),completion_tokens:Number(rawUsage.completion_tokens??rawUsage.output_tokens??0),total_tokens:Number(rawUsage.total_tokens??((Number(rawUsage.prompt_tokens??rawUsage.input_tokens)||0)+(Number(rawUsage.completion_tokens??rawUsage.output_tokens)||0))),request_metrics:{...requestMetrics,elapsed_ms:Date.now()-startedAt},rate_limits:rateLimits};
   return{value,usage};
  }
  catch(error){throw new GeminiDiagnosticError("GROQ_INVALID_RESPONSE","Le contenu retourné par Groq n'est pas un JSON valide.",{httpStatus:response.status,cause:error})}
 }
}
module.exports={GroqClient};
