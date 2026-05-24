/**
 * WasteVision - Ultra Professional Animations & Effects
 * Adds animated counters, ripple effects, and dynamic enhancements
 */

const Animations = {
  // Animated number counter
  animateCounter(element, target, duration = 1000, suffix = '') {
    if (!element) return;
    
    const start = 0;
    const startTime = performance.now();
    
    // Check if target is a decimal number
    const isDecimal = String(target).includes('.');
    
    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function (ease-out-cubic)
      const easeOut = 1 - Math.pow(1 - progress, 3);
      
      const current = start + (target - start) * easeOut;
      
      if (isDecimal) {
        element.textContent = current.toFixed(1) + suffix;
      } else {
        element.textContent = Math.floor(current) + suffix;
      }
      
      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }
    
    requestAnimationFrame(update);
  },

  // Add ripple effect to buttons
  initRippleEffect() {
    document.querySelectorAll('.btn').forEach(button => {
      button.addEventListener('click', function(e) {
        const rect = this.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const ripple = document.createElement('span');
        ripple.style.cssText = `
          position: absolute;
          left: ${x}px;
          top: ${y}px;
          width: 0;
          height: 0;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.4);
          transform: translate(-50%, -50%);
          pointer-events: none;
          animation: rippleEffect 0.6s ease-out forwards;
        `;
        
        this.style.position = 'relative';
        this.style.overflow = 'hidden';
        this.appendChild(ripple);
        
        setTimeout(() => ripple.remove(), 600);
      });
    });
  },

  // Add parallax effect to elements
  initParallax() {
    const parallaxElements = document.querySelectorAll('.kpi-card, .hero-stat');
    
    parallaxElements.forEach(el => {
      el.addEventListener('mousemove', (e) => {
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        
        const rotateX = (y - centerY) / 20;
        const rotateY = (centerX - x) / 20;
        
        el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px) scale(1.01)`;
      });
      
      el.addEventListener('mouseleave', () => {
        el.style.transform = 'perspective(1000px) rotateX(0) rotateY(0) translateY(0) scale(1)';
      });
    });
  },

  // Animate all KPI values on page load
  animateAllCounters() {
    const kpiValues = document.querySelectorAll('.kpi-value, .hero-value');
    
    kpiValues.forEach(el => {
      const text = el.textContent;
      const match = text.match(/([\d.]+)/);
      
      if (match) {
        const target = parseFloat(match[1]);
        const suffix = text.replace(match[1], '');
        el.textContent = '0' + suffix;
        
        // Add a small delay for staggered effect
        setTimeout(() => {
          this.animateCounter(el, target, 1200, suffix);
        }, Math.random() * 300);
      }
    });
  },

  // Add intersection observer for scroll animations
  initScrollAnimations() {
    const observerOptions = {
      threshold: 0.1,
      rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          observer.unobserve(entry.target);
        }
      });
    }, observerOptions);
    
    // Observe elements
    document.querySelectorAll('.bin-card, .chart-card, .panel').forEach(el => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(20px)';
      el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
      observer.observe(el);
    });
  },

  // Add typing effect to text
  typeWriter(element, text, speed = 50) {
    if (!element) return;
    
    let i = 0;
    element.textContent = '';
    
    function type() {
      if (i < text.length) {
        element.textContent += text.charAt(i);
        i++;
        setTimeout(type, speed);
      }
    }
    
    type();
  },

  // Initialize all animations
  init() {
    // Wait for DOM to be ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.initRippleEffect();
        this.initParallax();
        
        // Delay counter animation to ensure content is loaded
        setTimeout(() => {
          this.animateAllCounters();
        }, 500);
        
        this.initScrollAnimations();
      });
    } else {
      this.initRippleEffect();
      this.initParallax();
      
      setTimeout(() => {
        this.animateAllCounters();
      }, 500);
      
      this.initScrollAnimations();
    }
  },

  // Refresh animations (useful after page navigation)
  refresh() {
    this.initRippleEffect();
    this.initParallax();
    
    setTimeout(() => {
      this.animateAllCounters();
    }, 300);
  }
};

// Add ripple animation to CSS
const style = document.createElement('style');
style.textContent = `
  @keyframes rippleEffect {
    0% {
      width: 0;
      height: 0;
      opacity: 1;
    }
    100% {
      width: 300px;
      height: 300px;
      opacity: 0;
    }
  }
`;
document.head.appendChild(style);

// Auto-initialize
Animations.init();

// Export for use in other scripts
window.Animations = Animations;
