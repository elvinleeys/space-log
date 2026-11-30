-- 챗봇 묶음 분석 보고서 (docs/spec/screens/08-chat.md 3단계): '이번 주 기록 분석해줘' 같은 답의 전체 보고서.
-- 대화를 다시 열어도 '새 창으로 보기'·복사·기록으로 저장을 할 수 있게 답 메시지에 함께 남긴다. 보고서가 아닌 답은 null
alter table public.chat_message add column report jsonb;
