FROM directus/directus:12.7
ENV HOST 0.0.0.0
# Directus 12 defaults to false; Cloud Run terminates requests behind Google's proxy
ENV IP_TRUST_PROXY true
# Turn off the AI assistant sidebar, /ai routes and the MCP server
ENV AI_ENABLED false
ENV MCP_ENABLED false
COPY packages extensions
