type PromptType = 'emptyjson' | 'vrjson' | 'validatejson' | 'filljson' | 'imageextraction';

export interface PromptsModel {
  uId: string; // unique identifier
  aiModelPrompt: string; // the prompt text content
  type: PromptType; // type of prompt
  stateUId: string; // state unique identifier
  state: string; // state name or initials
  isSynced: boolean;
}

export interface PromptsResponse {
  genericPrompts: PromptsModel[];
  extractionPrompts: PromptsModel[];
}
