"""
MongoDB – almacena documentos fuente y mensajes de chat.
Si MongoDB no está disponible, se usa un fallback en memoria (solo para desarrollo).
"""
import logging
import os

logger = logging.getLogger("uvicorn.error")

MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
MONGO_DB = os.environ.get("MONGO_DB", "capacitaia_docs")

_client = None
_fallback = False


def get_mongo_db():
    global _client, _fallback
    if _fallback:
        return _FakeDB()
    if _client is None:
        try:
            from pymongo import MongoClient
            _client = MongoClient(MONGO_URL, serverSelectionTimeoutMS=2000)
            _client.admin.command("ping")
            logger.info("MongoDB conectado ✅")
        except Exception as e:
            logger.warning(f"MongoDB no disponible ({e}), usando almacenamiento en memoria")
            _fallback = True
            return _FakeDB()
    return _client[MONGO_DB]


# ── Fallback en memoria para desarrollo sin MongoDB ────────────────────────
class _FakeCollection:
    def __init__(self):
        self._docs = {}
        self._counter = 0

    def _new_id(self):
        import hashlib, time
        self._counter += 1
        return hashlib.md5(f"{time.time()}{self._counter}".encode()).hexdigest()

    def insert_one(self, doc):
        oid = self._new_id()
        doc = dict(doc)
        doc["_id"] = oid
        self._docs[oid] = doc
        class R:
            inserted_id = oid
        return R()

    def find(self, filt=None, proj=None):
        return list(self._docs.values())

    def find_one(self, filt=None, proj=None):
        if not filt:
            return next(iter(self._docs.values()), None)
        for d in self._docs.values():
            if all(d.get(k) == v for k, v in filt.items() if k != "_id"):
                return d
        return None

    def delete_one(self, filt):
        for k, d in list(self._docs.items()):
            match = True
            for fk, fv in filt.items():
                if fk == "_id" and str(d.get("_id")) == str(fv):
                    continue
                if d.get(fk) != fv:
                    match = False
            if match:
                del self._docs[k]
                class R:
                    deleted_count = 1
                return R()
        class R:
            deleted_count = 0
        return R()

    def sort(self, *a): return self
    def limit(self, n): return self


class _FakeDB:
    _cols = {}

    def __getitem__(self, name):
        if name not in self._cols:
            self._cols[name] = _FakeCollection()
        return self._cols[name]
