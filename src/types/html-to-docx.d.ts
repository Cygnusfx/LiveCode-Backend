declare module "html-to-docx" {
  interface HtmlToDocxOptions {
    orientation?: "portrait" | "landscape";
    margins?: {
      top?: number;
      right?: number;
      bottom?: number;
      left?: number;
      header?: number;
      footer?: number;
      gutter?: number;
    };
    title?: string;
    subject?: string;
    creator?: string;
    keywords?: string[];
    description?: string;
    lastModifiedBy?: string;
    revision?: number;
    createdAt?: Date;
    modifiedAt?: Date;
    headerType?: "default" | "first" | "even";
    header?: boolean;
    footerType?: "default" | "first" | "even";
    footer?: boolean;
    font?: string;
    fontSize?: number;
    complexScriptFontSize?: number;
    table?: { row?: { cantSplit?: boolean } };
    pageNumber?: boolean;
    skipFirstHeaderFooter?: boolean;
    lineNumber?: boolean;
    lineNumberOptions?: { countBy?: number; start?: number; restart?: string };
  }

  export default function HTMLtoDOCX(
    htmlString: string,
    headerHTMLString?: string | null,
    options?: HtmlToDocxOptions,
    footerHTMLString?: string | null,
  ): Promise<Buffer | ArrayBuffer | Blob>;
}
