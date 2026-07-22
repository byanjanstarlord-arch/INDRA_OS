import uuid
from django.db import models

class Document(models.Model):
    """
    Represents an ingested reference document (e.g. SOP, Safety Manual).
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255)
    file_path = models.TextField(blank=True, null=True)
    category = models.CharField(max_length=100, default='Safety Manual')
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title

class DocumentChunk(models.Model):
    """
    Stores individual text chunks parsed from an ingested document.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    document = models.ForeignKey(Document, on_delete=models.CASCADE, related_name='chunks')
    chunk_index = models.IntegerField()
    content = models.TextField()
    character_count = models.IntegerField()

    def __str__(self):
        return f"{self.document.title} - Chunk {self.chunk_index}"

class DocumentEmbedding(models.Model):
    """
    Stores vector embeddings generated for each parsed document chunk.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    chunk = models.ForeignKey(DocumentChunk, on_delete=models.CASCADE, related_name='embeddings')
    embedding = models.JSONField()  # Stores float list embedding (dim=768)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Embedding for Chunk {self.chunk.id}"
