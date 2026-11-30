from chunking import split_chunks


def test_짧은_문단은_한_조각으로_묶는다():
    assert split_chunks("첫 문단\n\n둘째 문단", size=100) == ["첫 문단\n\n둘째 문단"]


def test_크기를_넘으면_문단_사이에서_나눈다():
    assert split_chunks("가" * 60 + "\n\n" + "나" * 60, size=100) == ["가" * 60, "나" * 60]


def test_문장_경계가_없는_긴_문단은_크기대로_자른다():
    chunks = split_chunks("가" * 250, size=100)
    assert [len(c) for c in chunks] == [100, 100, 50]


def test_긴_문단은_문장이_끝나는_곳에서_나눈다():
    first, second, third = "가" * 40 + ".", "나" * 40 + "?", "다" * 40 + "!"
    assert split_chunks(f"{first} {second} {third}", size=100) == [
        f"{first}\n{second}",
        third,
    ]


def test_영상_자막은_줄_단위로_나눈다():
    lines = ["첫 번째 마디" * 5, "두 번째 마디" * 5, "세 번째 마디" * 5, "네 번째 마디" * 5]
    chunks = split_chunks("\n".join(lines), size=80)
    # 줄 중간에서 끊기지 않는다
    assert chunks == ["\n".join(lines[:2]), "\n".join(lines[2:])]


def test_긴_문단_뒤의_문단은_남은_조각에_이어_붙인다():
    long = " ".join(["가" * 30 + "."] * 4)
    chunks = split_chunks(f"{long}\n\n짧은 문단", size=100)
    assert chunks[-1].endswith("\n\n짧은 문단")
    assert all(len(c) <= 100 for c in chunks)


def test_빈_글은_조각이_없다():
    assert split_chunks("") == []
    assert split_chunks(" \n\n \n") == []
