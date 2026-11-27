import config from '/assets/js/ivra-config-91cd04e28d03.js';
for (const link of document.querySelectorAll('[data-ivra-whatsapp]')) {
  link.href = 'https://wa.me/' + config.whatsapp;
  link.target = '_blank';
  link.rel = 'noopener';
}
