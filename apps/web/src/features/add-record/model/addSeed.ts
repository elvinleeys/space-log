/** 기록 넣기 창을 여는 방법: '+ 기록 넣기'는 1단계(pick), 끌어다 놓기·붙여넣기는 담을 내용(파일·글)을 들고 바로 담는다 */
export interface AddSeed {
  step: 'pick' | 'form';
  files: File[];
  /** 붙여넣거나 끌어다 놓은 글. 링크와 나머지 글 항목으로 나뉜다 */
  text: string;
}
