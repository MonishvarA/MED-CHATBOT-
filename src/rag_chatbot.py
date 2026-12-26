from langchain_community.embeddings import HuggingFaceEmbeddings
from langchain_pinecone import PineconeVectorStore
from langchain_groq import ChatGroq
from langchain.chains import create_retrieval_chain
from langchain.chains.combine_documents import create_stuff_documents_chain
from langchain.prompts import ChatPromptTemplate

import os
from dotenv import load_dotenv

load_dotenv()

# -----------------------------
# EMBEDDING MODEL
# -----------------------------

embedding = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)

# -----------------------------
# PINECONE VECTOR DB
# -----------------------------

index_name = "medical-chatbot"

docsearch = PineconeVectorStore.from_existing_index(
    index_name=index_name,
    embedding=embedding
)

retriever = docsearch.as_retriever(
    search_type="similarity",
    search_kwargs={"k":3}
)

# -----------------------------
# LLM
# -----------------------------

chatModel = ChatGroq(
    model="llama-3.3-70b-versatile",
    groq_api_key=os.getenv("GROQ_API_KEY"),
    temperature=0.2
)

# -----------------------------
# PROMPT
# -----------------------------

system_prompt = (
    "You are a medical assistant for question answering. "
    "Use retrieved context to answer the question. "
    "If you don't know the answer, say you don't know. "
    "Keep answers short."
    "\n\n"
    "{context}"
)

prompt = ChatPromptTemplate.from_messages(
    [
        ("system", system_prompt),
        ("human", "{input}")
    ]
)

# -----------------------------
# RAG CHAIN
# -----------------------------

qa_chain = create_stuff_documents_chain(chatModel, prompt)

rag_chain = create_retrieval_chain(retriever, qa_chain)


def ask_rag(question: str):

    response = rag_chain.invoke({
        "input": question
    })

    return response["answer"]