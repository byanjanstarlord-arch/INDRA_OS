import os
import math
import requests
import logging
from django.conf import settings
from knowledge.models import DocumentEmbedding, DocumentChunk

logger = logging.getLogger(__name__)

class AIService:
    @staticmethod
    def get_embedding(text):
        """
        Generates text embedding using Gemini text-embedding-004 model.
        Falls back to a zero-vector list if the API key is not configured or fails.
        """
        api_key = getattr(settings, 'GEMINI_API_KEY', os.environ.get('GEMINI_API_KEY'))
        if not api_key:
            logger.warning("GEMINI_API_KEY is not configured. Returning mock embedding.")
            return [0.0] * 768

        url = f"https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key={api_key}"
        headers = {"Content-Type": "application/json"}
        payload = {
            "model": "models/text-embedding-004",
            "content": {"parts": [{"text": text}]}
        }

        try:
            response = requests.post(url, headers=headers, json=payload, timeout=10)
            if response.status_code == 200:
                result = response.json()
                return result['embedding']['values']
            else:
                logger.error(f"Gemini API returned error code {response.status_code}: {response.text}")
        except Exception as e:
            logger.error(f"Failed to generate embedding from Gemini API: {str(e)}")

        return [0.0] * 768

    @staticmethod
    def dot_product(v1, v2):
        return sum(x * y for x, y in zip(v1, v2))

    @staticmethod
    def magnitude(v):
        return math.sqrt(sum(x * x for x in v))

    @classmethod
    def cosine_similarity(cls, v1, v2):
        mag1 = cls.magnitude(v1)
        mag2 = cls.magnitude(v2)
        if mag1 == 0 or mag2 == 0:
            return 0.0
        return cls.dot_product(v1, v2) / (mag1 * mag2)

    @classmethod
    def retrieve_context(cls, query, top_k=3):
        """
        Calculates similarity scoring using pure-Python cosine similarity
        over stored document chunks, returning the top matching records.
        """
        query_vector = cls.get_embedding(query)
        if all(x == 0.0 for x in query_vector):
            return []

        embeddings = DocumentEmbedding.objects.select_related('chunk', 'chunk__document').all()
        scored_chunks = []

        for emb in embeddings:
            sim = cls.cosine_similarity(query_vector, emb.embedding)
            scored_chunks.append((sim, emb.chunk))

        # Sort by similarity score descending
        scored_chunks.sort(key=lambda x: x[0], reverse=True)
        return [chunk for sim, chunk in scored_chunks[:top_k]]

    @classmethod
    def generate_chat_response(cls, user_message, session_id=None):
        """
        Routes safety query request through OpenRouter Chat API.
        Enriches prompts with matching RAG knowledge base contexts.
        """
        # 1. Retrieve Context
        relevant_chunks = cls.retrieve_context(user_message)
        context_str = ""
        if relevant_chunks:
            context_str = "\n\n".join([
                f"[Source: {chunk.document.title}]\n{chunk.content}"
                for chunk in relevant_chunks
            ])

        # 2. Build Prompt
        system_instruction = (
            "You are the INDRA OS Safety Copilot, an AI assistant built to advise factory supervisors "
            "and engineers on safety compliance, standard operating procedures (SOPs), machine conditions, "
            "and risk mitigation.\n\n"
        )
        if context_str:
            system_instruction += (
                f"Use the following matching SOP/Manual excerpt to answer the user's question. "
                "If the context is insufficient, rely on best safety practices:\n"
                f"--- CONTEXT ---\n{context_str}\n--- END CONTEXT ---\n\n"
            )
        else:
            system_instruction += "No explicit SOP documents matched the query. Guide the user based on generic industry standards."

        # 3. Call OpenRouter
        api_key = getattr(settings, 'OPENROUTER_API_KEY', os.environ.get('OPENROUTER_API_KEY'))
        if not api_key:
            logger.warning("OPENROUTER_API_KEY is not configured. Returning mock response.")
            mock_reply = "<strong>[MOCK COPILOT]</strong> "
            if relevant_chunks:
                mock_reply += f"Matching SOP details retrieved: <br><pre>{relevant_chunks[0].content[:250]}...</pre><br>"
            mock_reply += "To enable live OpenRouter LLM completions, configure <code>OPENROUTER_API_KEY</code> in your <code>.env</code> file."
            return mock_reply

        url = "https://openrouter.ai/api/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:8000",
            "X-Title": "INDRA OS Safety Copilot"
        }
        payload = {
            "model": "openai/gpt-3.5-turbo", # Default fallback model
            "messages": [
                {"role": "system", "content": system_instruction},
                {"role": "user", "content": user_message}
            ]
        }

        # Override model if configured in settings
        model_override = getattr(settings, 'AI_CHAT_MODEL', None)
        if model_override:
            payload["model"] = model_override

        try:
            response = requests.post(url, headers=headers, json=payload, timeout=15)
            if response.status_code == 200:
                return response.json()['choices'][0]['message']['content']
            else:
                logger.error(f"OpenRouter returned error status {response.status_code}: {response.text}")
                return f"Error: OpenRouter API error code {response.status_code}."
        except Exception as e:
            logger.error(f"Failed to fetch completion from OpenRouter: {str(e)}")
            return f"Error: Failed to contact chat completion server ({str(e)})."
