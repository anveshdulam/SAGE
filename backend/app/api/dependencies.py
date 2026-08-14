from fastapi import Request

def get_rag_service(request: Request):
    # Retrieve the RAGService that was initialized during lifespan in main.py
    # Since main.py has the global services dictionary, we can import it.
    # To avoid circular imports, we just import it here.
    from app.main import services
    return services.get("rag_service")
