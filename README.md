### README for Web-HuggingFace-metadata<br>
##### NOTE: requires a (free) HuggingFace account and API Key = 'hk....'  
- The key is used by copying and pasting into the UI


<br>
##### How to Create a Hugging Face Account and Get an API Key


Visit [https://huggingface.co/join](https://huggingface.co/join)

- Fill in your username, email, and password, or sign up with GitHub/Google.  
- Click **Sign Up** and confirm your email (check y)
---
##### Log in to your Hugging Face account

Visit [https://huggingface.co/login](https://huggingface.co/login)

- Enter your credentials and sign in.

---
##### Access your API token

Go to [https://huggingface.co/settings/tokens](https://huggingface.co/settings/tokens)

- Click **New token**.  
- Give it a name (e.g., `my-app-token`) and select the appropriate scope (e.g., `read` for basic API access).  
- Click **Generate token**.

---

##### Copy your API key

- Copy the token and store it securely - you won't be able to see it again in full.
<br><br>








---
<br>

##### NOTE - the model with endpoint "HuggingFaceH4/zephyr-7b-beta" is free, but others may require a paid HuggingFace account which is $9/month.  
- for account information see https://huggingface.co/pricing<br><br>
<br><br>

##### USAGE:
- cd Web-HuggingFace-metadata

- Web-HuggingFace-metadata> npm run dev

- enter localhost:5173  in browser url area

- copy and paste the HuggingFace API Key token value into 'enter OPENAI API Key' text area (token begins with 'hf')

- choose a .gltf, .glb or .txt file -  the text-file must contain the following:
```{"extras":{"metadata":"<string>"}} ```which could hold, for exp., a research article
NOTE: For use with the central Viewer-Vite repository models it is necessasry to choose the .gltf, .glb or .txt file from the viewer-vite ./models directory or tree of directories.
Therefore the two repositories should be located adjacent to each other on the central USGS server.

- two possible actions:

- [1] Summarize: summarizes the 'extras.metadata' document  - writes to Summary

- [2] Ask a Question:  returns answers to queries about the entire metadata (or about any related topic) or even to display the entire metadata text itself - writes to Answer

