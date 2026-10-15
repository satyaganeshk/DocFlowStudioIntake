type FieldType = 'text' | 'file' | 'number' | 'radio' | 'chips' | 'autocomplete' | 'dropdown' | 'json' | 'textarea' | 'checkbox' | 'date';

interface DateValidation {
  isNext?: boolean;
  fieldToValidate?: string;
}

interface FieldValidation {
  type?: 'email' | 'url';
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  fileType?: '.pdf' | '.xls,.xlsx';
  precedingAnnotation?: string;
  typeOfInput?: 'uppercase' | 'lowercase' | 'capitalize';
  errorMessage?: string;
  dateIsNext?: DateValidation;
  min?: number;
}

export interface Options {
  uId?: string;
  value?: string | number | boolean;
  label: string;
  searchText?: string;
}

export interface FieldConfig {
  name: string;
  label: string;
  type: FieldType;
  typeOfInput?: 'uppercase' | 'lowercase' | 'capitalize';
  required?: boolean;
  options?: Options[];
  multiple?: boolean;
  validation?: FieldValidation;
  value?: string | number | boolean | string[] | number[];
  readOnly?: boolean;
  tooltip?: string;
  placeholder?: string;
  layout?: 'inline' | 'block';
}
