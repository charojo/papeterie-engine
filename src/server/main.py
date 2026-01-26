from src.server.app_factory import create_app

## @DOC
# ### Papeterie Engine: Backend Server
# The backend is built with **FastAPI** and serves as the primary coordination layer for:
# 1. **Scene Compilation**: Leverages Gemini to turn natural language prompts into
#    animation metadata.
# 2. **Asset Management**: Handles sprite uploads, green screen removal, and storage.
# 3. **Live Preview**: Orchestrates the rendering pipeline for the Theatre mode.

# Use Application Factory
app = create_app()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("src.server.main:app", host="0.0.0.0", port=8000, reload=True)
