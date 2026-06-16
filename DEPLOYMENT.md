# FitMate Deployment Guide

This guide provides instructions for building, testing, and deploying the FitMate full-stack application (Vite/React frontend + Node/Express backend).

---

## Environment Variables

The application can be configured using the following environment variables (both locally or in cloud provider dashboards):

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `PORT` | The port the Express server will listen on. | `5005` |
| `MONGO_URI` | MongoDB Connection URI. If left empty, the application falls back to a mock local file-based database (`backend/data/db.json`). | `mongodb://localhost:27017/fitmate` |
| `JWT_SECRET` | Secret key used for signing JSON Web Tokens. | `fitmate_secret_key_123` |
| `OPENAI_API_KEY` | OpenAI API key for visual progress analysis. If not provided, a rule-based mock engine will analyze uploads. | `your_openai_api_key` |

---

## 1. Local Deployment (Production Mode)

To test the production build on your local machine, follow these steps:

1. **Install Dependencies** for the entire project:
   ```bash
   npm run install-all
   ```

2. **Build the React Frontend**:
   ```bash
   npm run build
   ```
   This generates the production assets in `frontend/dist`.

3. **Start the Unified Server**:
   ```bash
   npm start
   ```
   The backend will detect the built frontend and serve it at `http://localhost:5005`.

---

## 2. Containerized Deployment (Docker)

A multi-stage `Dockerfile` is provided in the root directory. It compiles the frontend and copies the build into the final runner image.

### Building the Image
```bash
docker build -t fitmate-app .
```

### Running the Container
To run the container locally with environment variables:
```bash
docker run -p 5005:5005 \
  -e MONGO_URI="mongodb://your-db-host:port/dbname" \
  -e JWT_SECRET="your-jwt-secret-key" \
  -e OPENAI_API_KEY="your-openai-api-key" \
  fitmate-app
```

---

## 3. Deploying to Render (render.com)

Render is a popular and free-tier-friendly option for web apps.

1. **Create a Web Service** on Render and connect your GitHub repository.
2. Configure the following service settings:
   - **Environment**: `Node`
   - **Region**: Select a region close to your users
   - **Branch**: `main`
   - **Build Command**: `npm run install-all && npm run build`
   - **Start Command**: `npm start`
3. Add the required Environment Variables in the **Environment** tab:
   - `NODE_ENV` = `production`
   - `JWT_SECRET` = (generate a random strong key)
   - `MONGO_URI` = (your Atlas MongoDB connection string, if using MongoDB)
   - `OPENAI_API_KEY` = (your OpenAI API key, if using OpenAI Vision)
4. Click **Deploy Web Service**.

---

## 4. Deploying to Fly.io

1. **Install Fly CLI** and authenticate (`fly auth login`).
2. **Initialize Fly Project**:
   ```bash
   fly launch
   ```
   *Note: Select `Dockerfile` as the build mechanism when prompted.*
3. Set secrets:
   ```bash
   fly secrets set JWT_SECRET="your_secret" MONGO_URI="your_mongo_uri" OPENAI_API_KEY="your_openai_key"
   ```
4. **Deploy**:
   ```bash
   fly deploy
   ```
