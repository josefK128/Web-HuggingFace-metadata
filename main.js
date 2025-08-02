// main.js - LangChain.js implementation with Huggingface models

/*
USAGE:
cd Web-huggingface-metadata
Web-huggingface-metadata> npm run dev

enter localhost:5173  in browser url area

copy and paste the HUGGINGFACE_API_KEY value into 'enter HuggingFace API Key'
text area.

choose a .gltf, .glb or .txt file (the text-file must contain the following:
{"extras":{"metadata":"<string>"}}

[1] Summarize summarizes the 'extras.metadata' document  - writes to Summary
[2] Ask a Question returns answers to metadata queries - writes to Answer
*/


import { HuggingFaceInference } from "@langchain/community/llms/hf";
import { HumanMessage } from "@langchain/core/messages";
import { ChatOpenAI, OpenAIEmbeddings } from "@langchain/openai";
import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";
import { MemoryVectorStore } from "langchain/vectorstores/memory";
import { RetrievalQAChain } from "langchain/chains";



let fileContent = null;
let metadata = null;
let vectorStore = null;
let docs = null;
let model = null;



//get OpenRouter API_KEY
let api_key='';

// Load the key on app load
const savedKey = localStorage.getItem('huggingface_api_key');
if (savedKey) {
  api_key = savedKey;
  //document.getElementById('apiKeyInput').value = 'HUGGINGFACE_API_KEY Token recovered from localStorage - please continue below';
  console.log('HUGGINGFACE_API_KEY recovered from localStorage - make your requests.');
}

//retrieve OR read&save api_key
document.getElementById('saveApiKeyBtn').addEventListener('click', () => {
    const input = document.getElementById('apiKeyInput').value.trim();

    if (input) {
      api_key = input;
      console.log('API key saved:', api_key);
      // Optionally, store it in localStorage (if persistence is desired)
      localStorage.setItem('huggingface_api_key', api_key);
    } else {
      alert('Please enter a valid API key.');
    }
});

console.log('\nAPI key:', api_key);


// Initialize HuggingFace connection
const llm = new HuggingFaceInference({
  //model: "tiiuae/falcon-7b-instruct",
  //model: "gpt2",
  //model: "mistralai/Mistral-7B-Instruct-v0.1",
  //model: "mosaicml/mpt-7b-instruct",

  //model: "HuggingFaceH4/zephyr-7b-beta",   //for others see huggingface.co/models

  //model: "https://huggingface.co/HuggingFaceH4/zephyr-7b-beta",   //for others see huggingface.co/models - INCORRECT: model ID expected NOT URL
    //model: "Qwen/Qwen2.5-VL-7B-Instruct",   //for others see huggingface.co/models
  model: "TinyLlama/TinyLlama-1.1B-Chat-v1.0",   //for others see huggingface.co/models
    //model: "HuggingFaceH4/zephyr-7b-beta",   //for others see huggingface.co/models
    //model: "mistralai/Devstral-Small-2505",   //for others see huggingface.co/models
    apiKey: api_key             //HUGGINGFACE_API_KEY
});

//diagnostics
console.log("LLM object:", llm);



//buttons for actions - summarize and query
document.getElementById("summarizeBtn").addEventListener("click", summarizeFile);
document.getElementById("askBtn").addEventListener("click", askQuestion);



// Function to extract JSON from .glb (json + binary file)
function extractJsonContent(text) {
  const jsonStartKeyword = 'JSON';
  const keywordIndex = text.indexOf(jsonStartKeyword);
  if (keywordIndex === -1) {
    return null; // 'JSON' keyword not found
  }

  const openBraceIndex = text.indexOf('{', keywordIndex);
  if (openBraceIndex === -1) {
    return null; // Opening brace not found after 'JSON'
  }

  // Track the brace depth to find the matching closing brace
  let depth = 0;
  let endIndex = openBraceIndex;

  for (let i = openBraceIndex; i < text.length; i++) {
    if (text[i] === '{') {
      depth++;
    } else if (text[i] === '}') {
      depth--;
      if (depth === 0) {
        endIndex = i;
        break;
      }
    }
  }

  if (depth !== 0) {
    return null; // Unbalanced braces
  }

  const jsonContent = text.slice(openBraceIndex, endIndex + 1);  
  return jsonContent;
}
  


//function to extract metadata from JSON
async function extractExtrasMetadata(file) {
  try {
    //get fileExtension
    const fullName = file.name;
    const lastDotIndex = fullName.lastIndexOf('.');
    const fileName = lastDotIndex !== -1 ? fullName.slice(0, lastDotIndex) : fullName;
    const fileExtension = lastDotIndex !== -1 ? fullName.slice(lastDotIndex + 1) : '';
    console.log(`fileExtension = ${fileExtension}`);

    fileContent = await file.text();
    //console.log(`fileContent = ${fileContent}`) 

    //if file is .glb convert to.gltf
    if(fileExtension === 'glb'){
      fileContent = extractJsonContent(fileContent);
    }
    //console.log(`fileContent = ${fileContent}`) 

    //clean the content of unescaped line characters \n,\t,...
    fileContent = fileContent.replace(/[\u0000-\u001F]/g, " ");  // replace control chars with space

    // Try to parse the whole file as JSON first
    let json = null;
    try {
      json = JSON.parse(fileContent);
      console.log(`in extractExtrasMetadata json =`); 
      console.dir(json); 
    } catch {
      // If it's not clean JSON, try to extract a JSON-like object from the text using RegExp
      const match = fileContent.match(/{[\s\S]*}/);

      if (match) {
        json = JSON.parse(match[0]);
      } else {
        throw new Error("No JSON found in file - try another file");
      }
    }

    // Check for 'extras.metadata'
    if (
      json &&
      typeof json === "object" &&
      json.extras &&
      typeof json.extras === "object" &&
      json.extras.metadata &&
      typeof json.extras.metadata === "string"
    ) {
      return JSON.stringify(json.extras.metadata);
      //console.log(`s = ${s}`);
      //return s;
    } else {
      return `'extras.metadata' does not exist`;
    }

  } catch (err) {
    console.error("Error extracting metadata:", err);
    return `'extras.metadata' does not exist`;
  }
}



//function to summarize metadata
async function summarizeFile() {
  const fileInput = document.getElementById("fileInput");
  const summaryBox = document.getElementById("summaryOutput");
  api_key = document.getElementById("apiKeyInput").value;

  if (!api_key) {
    alert("Please enter your OpenAI API key.");
    return;
  }

  if (!fileInput.files.length) {
    alert("Please upload a .gltf file by giving a filepath");
    return;
  }

  try {
    const file = fileInput.files[0];
    console.log(`file = ${file}`);

    //get metadata if it exists
    metadata = await extractExtrasMetadata(file);
    console.log(`typeof metadata = ${typeof metadata}`);
    console.log(`metadata = ${metadata}`);

    const prompt = `
    Please summarize the following DeFi description in 5-6 sentences for a general audience:    
    """ 
    ${metadata}
    """
    `;
    const summary = await llm.invoke(prompt);

    //const summary = await llm.invoke(`Summarize the following:\n\n${metadata}`);
    //const summary = await llm.invoke(`You are an assistant that summarizes 3D model metadata for a technical report. Given the following metadata, write a concise summary:\n\n${metadata}`);


    //diagnostic
    //console.log(`Summary from LLM: *${summary}*`);    
    summaryBox.value = summary;

  } catch (error) {
    console.error("Error during summarization:", error);
    summaryBox.value = "An error occurred while summarizing the file.";
  }
}



//function to query metadata, or anything else...
async function askQuestion() {
  const input = document.getElementById("questionInput");
  const output = document.getElementById("answerOutput");

  if (!metadata || !llm ) {
    alert("Please summarize a file first.");
    return;
  }

  const question = input.value.trim();
  if (!question) return;

  try {
    const prompt = `Please briefly answer the following question:
    """
    ${question}
    """    
    Use the following text as a contextual reference:
    """ 
    ${metadata}
    """
    `;

    const answer = await llm.invoke(question);
    //diagnostics
    console.log(`answer is ${answer}`);
    output.value = answer;

  } catch (error) {
    console.error("Error answering question:", error);
    output.value = "An error occurred while answering the question.";
  }
}
