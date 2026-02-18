// Sample data structure for testing the extension
// You can copy this structure to test the popup without taking actual notes

const sampleData = {
  "subjects": {
    "Machine Learning": {
      "https://www.youtube.com/watch?v=example1": [
        { "timestamp": "00:45", "text": "Introduction to supervised learning" },
        { "timestamp": "05:30", "text": "Difference between regression and classification" },
        { "timestamp": "12:15", "text": "Key features: labeled data, training process" },
        { "timestamp": "18:22", "text": "Common algorithms: Linear Regression, Decision Trees" }
      ],
      "https://www.youtube.com/watch?v=example2": [
        { "timestamp": "02:10", "text": "Neural network basics - neurons and layers" },
        { "timestamp": "08:45", "text": "Activation functions: ReLU, Sigmoid, Tanh" },
        { "timestamp": "15:30", "text": "Backpropagation algorithm explained" }
      ]
    },
    "Data Structures": {
      "https://www.youtube.com/watch?v=example3": [
        { "timestamp": "01:20", "text": "Array vs Linked List - memory layout" },
        { "timestamp": "07:45", "text": "Time complexity: O(1) for array access" },
        { "timestamp": "12:30", "text": "Linked list advantage: dynamic size" }
      ]
    },
    "Web Development": {
      "https://www.youtube.com/watch?v=example4": [
        { "timestamp": "03:15", "text": "HTML semantic elements: header, nav, article" },
        { "timestamp": "09:20", "text": "CSS Flexbox layout - justify-content, align-items" },
        { "timestamp": "16:45", "text": "JavaScript DOM manipulation basics" },
        { "timestamp": "25:10", "text": "Event listeners and event delegation pattern" }
      ]
    }
  }
};

// To use this sample data:
// 1. Open Chrome DevTools (F12) while on a YouTube page
// 2. Go to the Console tab
// 3. Run: chrome.storage.local.set({ subjects: sampleData.subjects })
// 4. Open the extension popup to see the sample data

console.log('Sample data structure:', sampleData);
console.log('To load this data, run: chrome.storage.local.set({ subjects: ', sampleData.subjects, ' })');
