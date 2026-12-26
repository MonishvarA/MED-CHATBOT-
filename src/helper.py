import os

from langchain_pinecone import PineconeVectorStore
from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_groq import ChatGroq

from langchain.prompts import PromptTemplate
from langchain.chains.combine_documents import create_stuff_documents_chain
from langchain.chains import create_retrieval_chain


# --------------------------------------------------
# ENV VARIABLES
# --------------------------------------------------

PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")


# --------------------------------------------------
# EMBEDDING MODEL
# --------------------------------------------------

embedding = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)


# --------------------------------------------------
# VECTOR STORE (PINECONE)
# --------------------------------------------------

index_name = "medical-chatbot"

docsearch = PineconeVectorStore.from_existing_index(
    index_name=index_name,
    embedding=embedding
)

retriever = docsearch.as_retriever(
    search_type="similarity",
    search_kwargs={"k": 5}
)


# --------------------------------------------------
# LLM (UPDATED GROQ MODEL)
# --------------------------------------------------

llm = ChatGroq(
    model="llama-3.3-70b-versatile",
    temperature=0.2,
    max_tokens=1024,
    groq_api_key=GROQ_API_KEY
)


# --------------------------------------------------
# PROMPT
# --------------------------------------------------

prompt = PromptTemplate.from_template(
"""
You are a medical AI assistant.

Use the context below to answer the user's question.

Context:
{context}

Question:
{input}

Provide a clear, medically accurate response.
"""
)


# --------------------------------------------------
# RAG CHAIN
# --------------------------------------------------

question_answer_chain = create_stuff_documents_chain(
    llm,
    prompt
)

rag_chain = create_retrieval_chain(
    retriever,
    question_answer_chain
)