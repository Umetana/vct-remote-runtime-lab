import './lib/vct_sdk.js';

const sdk = window.VCT_SDK;
if (typeof sdk?.normalize !== 'function') throw new Error('VCT SDKを初期化できませんでした');

export const sdkVersion = sdk.VERSION;

function textMarkup(value) {
  const template = document.createElement('template');
  template.innerHTML = typeof value === 'string' ? value : '';
  const safe = document.createElement('template');
  // 正規化に渡すHTMLはテキスト・改行・絵文字の代替テキストに限定する。
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
      if (['SCRIPT', 'STYLE', 'IFRAME'].includes(node.tagName)) return NodeFilter.FILTER_REJECT;
      return ['IMG', 'BR'].includes(node.tagName) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
    }
  });
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) {
      safe.content.append(node.textContent);
    } else {
      const element = document.createElement(node.tagName);
      if (node.tagName === 'IMG') element.alt = node.alt;
      safe.content.append(element);
    }
  }
  return safe.innerHTML;
}

export function formatComment(raw) {
  const data = raw?.data;
  if (!data || typeof data !== 'object') return null;
  const source = [data.comment, data.text, data.message, data.body].find(
    (value) => typeof value === 'string' && value.trim()
  );
  const parsed = sdk.normalize({
    ...raw,
    data: {
      ...data,
      comment: textMarkup(source),
      text: '',
      message: '',
      body: '',
      translated: textMarkup(data.translated)
    }
  });
  return {
    name: data.displayName || data.name ? parsed.user.displayName : '',
    message: parsed.message.parts.map((part) => part.type === 'emoji' ? part.alt : part.content).join('').trim()
  };
}

export function entryAnimation() {
  return {
    keyframes: [
      { opacity: 0, transform: 'translateY(8px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ],
    duration: 260
  };
}
