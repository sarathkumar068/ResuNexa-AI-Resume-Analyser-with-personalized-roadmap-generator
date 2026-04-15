# Deployment Instructions

This guide provides step-by-step instructions on how to upload your code to GitHub and host your frontend web app on Netlify.

## 1. Preparing for GitHub

You now have an `.env` file in your `backend` directory which contains sensitive API keys. This file **must not** be uploaded to GitHub.
If you don't already have a `.gitignore` file, make sure to ignore `.env` files. Ensure you have these lines in your `.gitignore`:

```text
node_modules/
__pycache__/
*.env
.env
uploads/
```

## 2. Pushing Code to GitHub

1. **Initialize Git**: Open your terminal/command prompt in the root project folder (`Smart_Analyser`) and run:
   ```bash
   git init
   ```
2. **Add Files**: Stage all your files (this will automatically skip files listed in `.gitignore`):
   ```bash
   git add .
   ```
3. **Commit**: Save your changes locally:
   ```bash
   git commit -m "Initial commit for Smart Analyser"
   ```
4. **Create a Repository on GitHub**: 
   - Go to [GitHub](https://github.com), log in, and click the **New** repository button.
   - Name your repository (e.g., `smart-analyser`).
   - Do NOT initialize with a README, .gitignore, or license (leave it completely empty).
5. **Link and Push**: Copy the commands GitHub provides for an existing repository, typically:
   ```bash
   git branch -M main
   git remote add origin https://github.com/YourUsername/smart-analyser.git
   git push -u origin main
   ```

## 3. Hosting the Frontend on Netlify

Since your frontend is built with React/Vite, Netlify is a perfect place to host it.

1. **Log in to Netlify**: Go to [Netlify](https://www.netlify.com/) and log in using your GitHub account.
2. **Add New Site**: Go to your Netlify dashboard and click **Add new site** -> **Import an existing project**.
3. **Connect GitHub**: Choose GitHub as your Git provider and authorize Netlify.
4. **Select Repository**: Search for and select the `smart-analyser` repository you just created.
5. **Configure Build Settings**:
   - **Base directory**: `frontend` (Since your React app is inside the `frontend` folder).
   - **Build command**: `npm run build`
   - **Publish directory**: `frontend/dist` (Vite creates a `dist` folder upon building).
6. **Deploy**: Click the **Deploy site** button.

Netlify will now build your frontend. Once completed, you will receive a public URL for your website!

### Note on Backend (FastAPI) Hosting

Netlify is only for static files (the Frontend). To host your Python FastAPI backend, you will need a service like **Render**, **Railway**, or **PythonAnywhere**. 
Once you deploy the backend, remember to update your Frontend's API base URL to point to the live backend URL instead of `http://localhost:8001`.
