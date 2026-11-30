"""글을 원문 조각으로 나눈다. 문단 단위로 자르고 정해진 크기 안팎으로 묶는다."""

import re

import config

# 문장이 끝나는 곳(마침표·물음표·느낌표 뒤 공백) 또는 줄바꿈. 자막은 줄마다 한 마디라 줄바꿈이 경계다
SENTENCE_END = re.compile(r"(?<=[.!?。])\s+|\n+")


def split_chunks(text: str, size: int = config.CHUNK_SIZE) -> list[str]:
    chunks: list[str] = []
    current = ""
    for paragraph in re.split(r"\n\s*\n", text):
        paragraph = paragraph.strip()
        if not paragraph:
            continue
        if len(paragraph) > size:
            # 한 문단이 크기를 넘으면(문단이 없는 영상 자막 등) 문장·줄이 끝나는 곳에서 나눈다
            if current:
                chunks.append(current)
            *full, current = _pack_sentences(paragraph, size)
            chunks.extend(full)
            continue
        if current and len(current) + len(paragraph) + 2 > size:
            chunks.append(current)
            current = ""
        current = f"{current}\n\n{paragraph}" if current else paragraph
    if current:
        chunks.append(current)
    return chunks


def _pack_sentences(paragraph: str, size: int) -> list[str]:
    """문장을 크기 안에서 이어 붙인다. 문장 하나가 크기를 넘으면 그 문장만 크기대로 자른다."""
    chunks: list[str] = []
    current = ""
    for sentence in SENTENCE_END.split(paragraph):
        sentence = sentence.strip()
        if not sentence:
            continue
        if current and len(current) + len(sentence) + 1 > size:
            chunks.append(current)
            current = ""
        while len(sentence) > size:
            chunks.append(sentence[:size])
            sentence = sentence[size:]
        current = f"{current}\n{sentence}" if current else sentence
    return chunks + [current] if current else chunks
