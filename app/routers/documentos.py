from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status

from ..db_mongo import get_mongo_db
from ..repository_sql import SqlRepository, get_repo
from ..schemas import DocumentoOut
from ..security import Usuario, usuario_actual

router = APIRouter(prefix="/api/documentos", tags=["Documentos"])

Repo = Annotated[SqlRepository, Depends(get_repo)]


def _col():
    return get_mongo_db()["documentos"]


def _str_id(doc_id: str):
    try:
        from bson import ObjectId
        return ObjectId(doc_id)
    except Exception:
        return doc_id


@router.get("", response_model=list[DocumentoOut])
def listar_documentos(usuario: Usuario) -> list[DocumentoOut]:
    docs = []
    for d in _col().find({}, {"contenido": 0}).sort("subido_en", -1).limit(100):
        docs.append(
            DocumentoOut(
                id=str(d["_id"]),
                nombre=d.get("nombre", ""),
                categoria=d.get("categoria", "General"),
                tamanio=d.get("tamanio", 0),
                subido_en=d.get("subido_en", datetime.now(timezone.utc)),
            )
        )
    return docs


@router.post("", response_model=DocumentoOut, status_code=status.HTTP_201_CREATED)
async def subir_documento(
    usuario: Usuario,
    repo: Repo,
    archivo: UploadFile = File(...),
    categoria: str = "General",
) -> DocumentoOut:
    contenido_bytes = await archivo.read()
    texto = ""
    nombre = archivo.filename or "sin_nombre"
    if nombre.lower().endswith(".pdf"):
        try:
            import io
            from pypdf import PdfReader
            reader = PdfReader(io.BytesIO(contenido_bytes))
            texto = "\n".join(p.extract_text() or "" for p in reader.pages)
        except Exception:
            texto = ""
    else:
        try:
            texto = contenido_bytes.decode("utf-8", errors="ignore")
        except Exception:
            texto = ""

    doc = {
        "nombre": nombre,
        "categoria": categoria,
        "tamanio": len(contenido_bytes),
        "contenido": texto,
        "subido_en": datetime.now(timezone.utc),
        "usuario_id": usuario.id,
    }
    result = _col().insert_one(doc)
    repo.registrar_actividad("📄", f"Documento subido: {nombre}", usuario.id)
    return DocumentoOut(
        id=str(result.inserted_id),
        nombre=nombre,
        categoria=categoria,
        tamanio=doc["tamanio"],
        subido_en=doc["subido_en"],
    )


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
def eliminar_documento(doc_id: str, usuario: Usuario):
    result = _col().delete_one({"_id": _str_id(doc_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Documento no encontrado")
