@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@300;400;500;600&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,500;1,300&family=Inter:wght@200;300;400;500;600&family=Space+Grotesk:wght@300;400;500&display=swap');
@import "tailwindcss";

@theme {
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-serif: "Cormorant Garamond", "Cinzel", serif;
  --font-display: "Cinzel", "Space Grotesk", sans-serif;
}

/* Custom scrollbar matching luxury theme */
::-webkit-scrollbar {
  width: 5px;
}
::-webkit-scrollbar-track {
  background: #050505;
}
::-webkit-scrollbar-thumb {
  background: #d4af37;
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover {
  background: #ebd074;
}

/* Base custom styles */
body {
  background-color: #050505;
  color: #ffffff;
  font-family: var(--font-sans);
  overflow-x: hidden;
}

/* Glassmorphism base utility classes */
.glass-panel {
  background: rgba(10, 10, 10, 0.7);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(212, 175, 55, 0.1);
}

.glass-panel-hover:hover {
  border-color: rgba(212, 175, 55, 0.35);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.8), 0 0 30px rgba(212, 175, 55, 0.05);
}

/* Custom fade effects */
.transition-luxury {
  transition: all 0.8s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes float-slow {
  0%, 100% {
    transform: translateY(0px) rotate(0deg);
  }
  50% {
    transform: translateY(-15px) rotate(1deg);
  }
}

.animate-float-slow {
  animation: float-slow 8s ease-in-out infinite;
}

/* Hide cursor on original elements by default, but completely restore standard pointer & mouse arrow inside the Admin control panel */
@media (pointer: fine) {
  body:not(.admin-open),
  body:not(.admin-open) button,
  body:not(.admin-open) a,
  body:not(.admin-open) input,
  body:not(.admin-open) textarea,
  body:not(.admin-open) select,
  body:not(.admin-open) [role="button"],
  body:not(.admin-open) .cursor-pointer {
    cursor: none !important;
  }

  /* Restore normal system mouse pointer arrow inside the admin panel */
  .admin-open,
  .admin-open body,
  .admin-open button,
  .admin-open a,
  .admin-open input,
  .admin-open textarea,
  .admin-open select,
  .admin-open [role="button"],
  .admin-open .cursor-pointer {
    cursor: auto !important;
  }
  
  .admin-open button,
  .admin-open a,
  .admin-open [role="button"],
  .admin-open .cursor-pointer {
    cursor: pointer !important;
  }
  
  .admin-open input,
  .admin-open textarea {
    cursor: text !important;
  }

  /* Completely hide custom golden cursor when administration screen is active */
  .admin-open .custom-cursor-dot,
  .admin-open .custom-cursor-outline {
    display: none !important;
  }
}
