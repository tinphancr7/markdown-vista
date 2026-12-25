const words={
en:{
 toc:'Contents',closeToc:'Close contents',findHeading:'Find a heading',noHeadings:'No headings yet.',noHeadingMatch:'No matching headings.',
 modes:'View mode',preview:'Preview',split:'Split',splitHint:'Split view: edit Markdown beside the preview (Alt+2). Double-click the preview to find its source.',read:'Read',previewHint:'Preview (Alt+1)',readHint:'Focused reading (Alt+3)',exit:'Exit',exitHint:'Exit focused reading (Esc)',
 find:'Find in document (Ctrl+F)',findLabel:'Find in document',next:'Next match (Enter)',previous:'Previous match (Shift+Enter)',close:'Close',noMatch:'No results',
 back:'Back',backHint:'Back to where you were (Alt+←)',
 appearance:'Appearance',tabPage:'Page',tabEditor:'Editor',groupText:'Text',groupCode:'Code blocks',font:'Font',fontAuto:'Match theme',fontSans:'Sans-serif',fontSerif:'Serif',fontMono:'Monospace',reset:'Restore defaults',resetDone:'Default appearance restored.',undo:'Undo',
 palette:'Color theme',export:'Export',exportHint:'Save or copy the document',exportTitle:'Export',exportTheme:'Page colors',asShown:'As shown',lightPage:'Light',darkPage:'Dark',
 saveHtml:'Save as HTML',saveHtmlNote:'One file. Open it in a browser to print or save a PDF.',copyRich:'Copy for Word or Google Docs',copyRichNote:'Keeps headings, tables and diagrams. Formulas are pasted as TeX.',richCopied:'Copied. Paste it into your document.',copyFailed:'Could not copy. Click the button again.',
 savePng:'Save as PNG image',saveSvg:'Save as SVG image',imageSaved:'Image saved.',imageFailed:'Could not save the image. Try again in Orca Desktop.',size:'Text size',smaller:'Smaller text',larger:'Larger text',
 spacing:'Line spacing',compact:'Compact',normal:'Normal',relaxed:'Relaxed',axis:'Layout',auto:'Automatic',row:'Side by side',column:'Stacked',
 wide:'Full width',numbers:'Line numbers',wrap:'Wrap long lines',breaks:'Keep single line breaks',sync:'Sync scrolling',language:'Language',followOrca:'Match Orca',paper:'Ivory paper',contrast:'High contrast',
 toolbar:'Formatting toolbar',levelHint:'Paragraph style',plainText:'Text',heading1:'Heading 1',heading2:'Heading 2',heading3:'Heading 3',heading4:'Heading 4',heading5:'Heading 5',heading6:'Heading 6',
 boldHint:'Bold (Ctrl+B)',italicHint:'Italic (Ctrl+I)',strikeHint:'Strikethrough',codeHint:'Inline code',bulletHint:'Bulleted list',numberHint:'Numbered list',taskHint:'Checklist',quoteHint:'Quote',linkHint:'Link (Ctrl+K)',tableHint:'Insert table',codeBlockHint:'Code block',diagramHint:'Insert Mermaid diagram',
 tableColumn:'Column',sampleStart:'Start',sampleEnd:'End',
 stats:'{words} words · {minutes} min read',statsOne:'1 word',
 keys:'Keyboard shortcuts',keysShort:'Shortcuts',keysHint:'Keyboard shortcuts (?)',keysView:'View',keysEdit:'Editing',keysDiagram:'Enlarged diagram',keyUndo:'Undo',keyRedo:'Redo',keyBold:'Bold',keyItalic:'Italic',keyLink:'Link',keyIndent:'Move list item in or out',keyLeave:'Leave the editor',keyEsc:'Close a panel or leave reading',keyZoom:'Zoom',keyFit:'Fit to window',keyMove:'Move',keyMatch:'Next or previous match',
 divider:'Resize panes',dividerHint:'Drag to resize · Double-click to reset',view:'Markdown preview',source:'Markdown source',
 viewer:'Mermaid diagram viewer',zoomOut:'Zoom out (−)',zoomIn:'Zoom in (+)',actual:'Actual size',fit:'Fit to window (0)',closeEsc:'Close (Esc)',canvas:'Drag or use the arrow keys to move the diagram',
 collapse:'Collapse {name}',expand:'Expand {name}',foldCode:'Collapse code',openCode:'Expand code',wrapLines:'Wrap lines',copyCode:'Copy code',copyAnchor:'Copy link to this heading',
 enlarge:'Enlarge diagram',table:'Data table',meta:'Document properties',image:'Image',remoteImage:'Online image',localImage:'Local image · {src}',openImage:'Open image in browser',copyImage:'Copy image path',
 task:'Mark as done: {name}',note:'Note',tip:'Tip',important:'Important',warning:'Warning',caution:'Caution',
 imageBlocked:'Orca does not let plugins load images.',imagesNote:'Images appear as labels because Orca does not let plugins load them.',gotIt:'Got it',
 empty:'This document is empty.',emptySplit:'Type in the editor and the preview appears here.',startWriting:'Start writing',
 badDiagram:'This Mermaid diagram could not be drawn. Check its syntax.',badLine:'Mermaid could not read:',lastDrawing:'Last working version shown.',
 copied:'Copied',copyText:'Text to copy',copyManual:'Press {key} to copy the selected text.',saved:'HTML saved.',saveFailed:'Could not save the HTML. Try again in Orca Desktop.',
 prefsFailed:'Could not save your appearance settings.',drawFailed:'Part of this document could not be displayed.',noAnchor:'That heading is not in this document.',
 linkFailed:'Orca could not open this link.',relative:'Orca does not let plugins open other files: {url}',copyPath:'Copy path',readOnly:'This document is read-only.',noDocument:'No document received. Reopen the Markdown Vista tab.'
},
vi:{
 toc:'Mục lục',closeToc:'Đóng mục lục',findHeading:'Tìm tiêu đề',noHeadings:'Chưa có tiêu đề.',noHeadingMatch:'Không tìm thấy tiêu đề.',
 modes:'Chế độ xem',preview:'Xem trước',split:'Chia đôi',splitHint:'Chia đôi để soạn Markdown (Alt+2). Nhấp đúp vào bản xem để tới dòng nguồn.',read:'Đọc',previewHint:'Xem trước (Alt+1)',readHint:'Đọc tập trung (Alt+3)',exit:'Thoát',exitHint:'Thoát chế độ đọc (Esc)',
 find:'Tìm trong tài liệu (Ctrl+F)',findLabel:'Tìm trong tài liệu',next:'Kết quả sau (Enter)',previous:'Kết quả trước (Shift+Enter)',close:'Đóng',noMatch:'Không có kết quả',
 back:'Quay lại',backHint:'Quay lại chỗ vừa đọc (Alt+←)',
 appearance:'Giao diện',tabPage:'Trang',tabEditor:'Khung soạn',groupText:'Chữ',groupCode:'Khối code',font:'Phông chữ',fontAuto:'Theo màu nền',fontSans:'Không chân',fontSerif:'Có chân',fontMono:'Đơn cách',reset:'Đặt lại mặc định',resetDone:'Đã đặt lại giao diện mặc định.',undo:'Hoàn tác',
 palette:'Bảng màu',export:'Xuất',exportHint:'Lưu hoặc sao chép tài liệu',exportTitle:'Xuất tài liệu',exportTheme:'Màu trang',asShown:'Như đang xem',lightPage:'Nền sáng',darkPage:'Nền tối',
 saveHtml:'Lưu thành HTML',saveHtmlNote:'Gói trong một file. Mở bằng trình duyệt để in hoặc lưu PDF.',copyRich:'Chép sang Word, Google Docs',copyRichNote:'Giữ tiêu đề, bảng và sơ đồ. Công thức được dán dạng TeX.',richCopied:'Đã sao chép. Hãy dán vào tài liệu của bạn.',copyFailed:'Chưa sao chép được. Hãy bấm lại nút này.',
 savePng:'Lưu thành ảnh PNG',saveSvg:'Lưu thành ảnh SVG',imageSaved:'Đã lưu ảnh.',imageFailed:'Không lưu được ảnh. Hãy thử lại trong Orca Desktop.',size:'Cỡ chữ',smaller:'Giảm cỡ chữ',larger:'Tăng cỡ chữ',
 spacing:'Giãn dòng',compact:'Gọn',normal:'Vừa',relaxed:'Thoáng',axis:'Bố cục',auto:'Tự động',row:'Trái · phải',column:'Trên · dưới',
 wide:'Mở rộng trang',numbers:'Số dòng',wrap:'Ngắt dòng dài',breaks:'Giữ xuống dòng đơn',sync:'Cuộn đồng bộ',language:'Ngôn ngữ',followOrca:'Theo Orca',paper:'Giấy ngà',contrast:'Tương phản cao',
 toolbar:'Thanh định dạng',levelHint:'Kiểu đoạn',plainText:'Văn bản',heading1:'Tiêu đề 1',heading2:'Tiêu đề 2',heading3:'Tiêu đề 3',heading4:'Tiêu đề 4',heading5:'Tiêu đề 5',heading6:'Tiêu đề 6',
 boldHint:'In đậm (Ctrl+B)',italicHint:'In nghiêng (Ctrl+I)',strikeHint:'Gạch ngang',codeHint:'Code trong dòng',bulletHint:'Danh sách dấu chấm',numberHint:'Danh sách đánh số',taskHint:'Checklist',quoteHint:'Trích dẫn',linkHint:'Liên kết (Ctrl+K)',tableHint:'Chèn bảng',codeBlockHint:'Khối code',diagramHint:'Chèn sơ đồ Mermaid',
 tableColumn:'Cột',sampleStart:'Bắt đầu',sampleEnd:'Kết thúc',
 stats:'{words} từ · đọc khoảng {minutes} phút',statsOne:'1 từ',
 keys:'Phím tắt',keysShort:'Phím tắt',keysHint:'Phím tắt (?)',keysView:'Xem',keysEdit:'Soạn thảo',keysDiagram:'Sơ đồ phóng to',keyUndo:'Hoàn tác',keyRedo:'Làm lại',keyBold:'In đậm',keyItalic:'In nghiêng',keyLink:'Chèn liên kết',keyIndent:'Lùi mục danh sách vào hoặc ra',keyLeave:'Rời khung soạn',keyEsc:'Đóng bảng hoặc thoát chế độ đọc',keyZoom:'Phóng to, thu nhỏ',keyFit:'Vừa khung',keyMove:'Di chuyển',keyMatch:'Kết quả sau hoặc trước',
 divider:'Đổi kích thước hai khung',dividerHint:'Kéo để thay đổi kích thước · Nhấp đúp để đặt lại',view:'Bản xem Markdown',source:'Nguồn Markdown',
 viewer:'Xem sơ đồ Mermaid',zoomOut:'Thu nhỏ (−)',zoomIn:'Phóng to (+)',actual:'Kích thước gốc',fit:'Vừa khung (0)',closeEsc:'Đóng (Esc)',canvas:'Kéo hoặc dùng phím mũi tên để di chuyển sơ đồ',
 collapse:'Thu gọn {name}',expand:'Mở rộng {name}',foldCode:'Thu gọn code',openCode:'Mở rộng code',wrapLines:'Ngắt dòng',copyCode:'Sao chép code',copyAnchor:'Sao chép liên kết đến mục này',
 enlarge:'Phóng to sơ đồ',table:'Bảng dữ liệu',meta:'Thông tin tài liệu',image:'Ảnh',remoteImage:'Ảnh trực tuyến',localImage:'Ảnh cục bộ · {src}',openImage:'Mở ảnh bên ngoài',copyImage:'Sao chép đường dẫn ảnh',
 task:'Đánh dấu hoàn thành: {name}',note:'Ghi chú',tip:'Mẹo',important:'Quan trọng',warning:'Cảnh báo',caution:'Chú ý',
 imageBlocked:'Orca không cho plugin tải ảnh.',imagesNote:'Ảnh hiện dưới dạng nhãn vì Orca không cho plugin tải ảnh.',gotIt:'Đã hiểu',
 empty:'Tài liệu này đang trống.',emptySplit:'Hãy gõ vào khung soạn, bản xem sẽ hiện ở đây.',startWriting:'Bắt đầu viết',
 badDiagram:'Không thể vẽ sơ đồ Mermaid. Hãy kiểm tra cú pháp.',badLine:'Mermaid không đọc được:',lastDrawing:'Đang giữ bản vẽ gần nhất.',
 copied:'Đã sao chép',copyText:'Nội dung sao chép',copyManual:'Nhấn {key} để sao chép phần đã chọn.',saved:'Đã lưu HTML.',saveFailed:'Không lưu được HTML. Hãy thử lại trong Orca Desktop.',
 prefsFailed:'Không lưu được giao diện.',drawFailed:'Không hiển thị được một phần tài liệu.',noAnchor:'Không tìm thấy mục này trong tài liệu.',
 linkFailed:'Orca không mở được liên kết này.',relative:'Orca không cho plugin mở tệp khác: {url}',copyPath:'Chép đường dẫn',readOnly:'Tài liệu này chỉ cho phép đọc.',noDocument:'Chưa nhận được tài liệu. Vui lòng mở lại tab Markdown Vista.'
}}
// Labels of the CodeMirror search panel.
const editorWords={en:{
 next:'Next',previous:'Previous',all:'Select all','match case':'Match case',regexp:'Regular expression','by word':'Whole word',replace:'Replace','replace all':'Replace all',close:'Close'
},vi:{
 Find:'Tìm',Replace:'Thay bằng',next:'Sau',previous:'Trước',all:'Chọn tất cả','match case':'Phân biệt hoa thường',regexp:'Biểu thức chính quy','by word':'Nguyên từ',
 replace:'Thay','replace all':'Thay tất cả',close:'Đóng','current match':'kết quả hiện tại','on line':'ở dòng','replaced match on line $':'đã thay ở dòng $','replaced $ matches':'đã thay $ kết quả',
 'Go to line':'Đến dòng',go:'Đi'}}
export const languages=Object.keys(words)
export const mac=/mac|iphone|ipad/i.test(navigator.platform)
let lang='en'
export const current=()=>lang
export const editorPhrases=()=>editorWords[lang]
export const t=(key,vars={})=>(words[lang][key]??words.en[key]??key).replace(/\{(\w+)\}/g,(_,name)=>vars[name]??'').replace('Ctrl+',mac?'⌘':'Ctrl+').replace('Alt+',mac?'⌥':'Alt+')
export function translate(root=document){
  for(const el of root.querySelectorAll('[data-t]'))el.textContent=t(el.dataset.t)
  for(const el of root.querySelectorAll('[data-hint]')){el.title=t(el.dataset.hint);el.setAttribute('aria-label',t(el.dataset.name||el.dataset.hint))}
  for(const el of root.querySelectorAll('[data-aria]'))el.setAttribute('aria-label',t(el.dataset.aria))
  for(const el of root.querySelectorAll('[data-placeholder]'))el.placeholder=t(el.dataset.placeholder)
}
/** `choice` is a supported language, or `auto` for the language Orca itself uses. */
export function setLanguage(choice){
  const wanted=choice==='auto'?String(globalThis.orca?.locale||navigator.language||'en').toLowerCase().split(/[-_]/)[0]:choice
  lang=languages.includes(wanted)?wanted:'en'
  document.documentElement.lang=lang
  translate()
}
