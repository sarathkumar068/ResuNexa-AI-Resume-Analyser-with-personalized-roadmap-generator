import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

# Key from your file
API_KEY = os.getenv("GEMINI_API_KEY")
if not API_KEY:
    raise ValueError("GEMINI_API_KEY not found in .env file")
genai.configure(api_key=API_KEY)
try:
    print("Testing API Key with model 'gemini-pro'...")
    model = genai.GenerativeModel('gemini-pro')
    response = model.generate_content("Hello, this is a test.")
    print("\nSuccess! API Response:")
    print(response.text)
except Exception as e:
    print("\nError Testing API:")
    print(str(e))
