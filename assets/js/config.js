/* DISHA CMS – one place for the backend address.
   The Spring Boot backend runs on port 9094 (server.port in application.properties). Change it here only (e.g. for a live server:
   window.DISHA_API_BASE = 'https://api.your-domain.com'). Every admin page reads window.DISHA_API_BASE. */
window.DISHA_API_BASE = window.DISHA_API_BASE || ('http://' + (location.hostname || 'localhost') + ':9094');
window.DISHACMS_API_BASE = window.DISHACMS_API_BASE || window.DISHA_API_BASE;
