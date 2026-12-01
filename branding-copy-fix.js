(function () {
  'use strict';

  const replacements = [
    ['球员工坊', '我的GOAT球员'],
    ['选择要进入的模式，构建你的下一名篮球球员', '选择模式，创造你的GOAT球员'],
    ['选择要进去的模式，构建你的下一名篮球球员', '选择模式，创造你的GOAT球员'],
    ['选择四组总决赛中的败方球员，开始重构流程。', '选择一场经典战役的败方，与你的GOAT球员一起改写历史'],
    ['选择四组总决赛中的败方球员，开始重构流程', '选择一场经典战役的败方，与你的GOAT球员一起改写历史'],
    ['球员构建、赛季模拟与总决赛改写', '']
  ];

  function rewriteText(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node;
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach((textNode) => {
      let value = textNode.nodeValue;
      replacements.forEach(([from, to]) => { value = value.split(from).join(to); });
      if (value !== textNode.nodeValue) {
        textNode.nodeValue = value;
        if (!value.trim() && textNode.parentElement && !textNode.parentElement.textContent.trim()) {
          textNode.parentElement.remove();
        }
      }
    });
  }

  document.title = '我的GOAT球员';
  rewriteText(document.body);
  new MutationObserver((records) => {
    records.forEach((record) => {
      record.addedNodes.forEach((node) => {
        if (node.nodeType === Node.ELEMENT_NODE) rewriteText(node);
        else if (node.nodeType === Node.TEXT_NODE) {
          let value = node.nodeValue;
          replacements.forEach(([from, to]) => { value = value.split(from).join(to); });
          node.nodeValue = value;
        }
      });
    });
  }).observe(document.body, { childList: true, subtree: true });
})();
