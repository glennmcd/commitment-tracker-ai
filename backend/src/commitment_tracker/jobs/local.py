"""Text jobs without AWS, for running the API on a laptop (`LOCAL_JOBS=true`).

Jobs live in memory and the worker runs inside the API process, on the event loop that serves the
requests. There is no audio: uploads and sample clips fail the way an unreachable Transcribe would.
"""

import asyncio
import logging
from concurrent.futures import Future

from commitment_tracker.extractor.extractor import Extractor
from commitment_tracker.guardrails.spend import SpendCap
from commitment_tracker.jobs.audio_store import StoredAudio
from commitment_tracker.jobs.memory import MemoryJobStore
from commitment_tracker.jobs.samples import load_catalog
from commitment_tracker.jobs.service import JobService
from commitment_tracker.jobs.worker import JobWorker
from commitment_tracker.transcription.protocol import AudioRef, TimedTurn

logger = logging.getLogger(__name__)


class NoAudioStore:
    bucket = "local"

    def read(self, key: str) -> StoredAudio | None:
        return None

    def delete(self, key: str) -> None:
        return None


class NoTranscriber:
    def start(self, audio: AudioRef, job_id: str) -> None:
        raise RuntimeError("audio is not available when running locally")

    def result(self, job_id: str) -> list[TimedTurn]:
        raise LookupError(job_id)

    def delete(self, job_id: str) -> None:
        return None


class InProcessDispatcher:
    """Runs a text job on `loop`, the loop the extractor's HTTP client belongs to. `dispatch` is
    called from a worker thread, so it hands the job over thread-safely."""

    def __init__(self, worker: JobWorker, loop: asyncio.AbstractEventLoop) -> None:
        self._worker = worker
        self._loop = loop
        self._running: set[Future[None]] = set()

    def dispatch(self, job_id: str) -> None:
        future = asyncio.run_coroutine_threadsafe(self._worker.on_text_job(job_id), self._loop)
        self._running.add(future)  # a reference keeps the job from being collected mid-run
        future.add_done_callback(self._running.discard)
        logger.info("local worker started job_id=%s", job_id)


def build_local_job_service(
    extractor: Extractor, loop: asyncio.AbstractEventLoop, spend: SpendCap | None = None
) -> JobService:
    store = MemoryJobStore()
    audio, transcriber = NoAudioStore(), NoTranscriber()
    worker = JobWorker(store, audio, transcriber, extractor, spend=spend)
    return JobService(
        store,
        audio,
        transcriber,
        load_catalog(),
        InProcessDispatcher(worker, loop),
        spend=spend,
    )
