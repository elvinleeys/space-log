/** 기록 넣기 창을 여는 방법: '+ 기록 넣기'는 1단계(pick), 끌어다 놓기·붙여넣기는 내용을 담아 2단계(form) */
export interface AddSeed {
  step: 'pick' | 'form';
  files: File[];
  memo: string;
}
