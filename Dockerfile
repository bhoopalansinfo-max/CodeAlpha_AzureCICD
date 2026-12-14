# Use the official lightweight Nginx image
FROM nginx:stable-alpine

# Add application metadata
LABEL maintainer="Bhoopalan Sampathkumar"
LABEL description="CodeAlpha Azure CI/CD Dashboard"

# Copy the custom Nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy application files
COPY index.html /usr/share/nginx/html/index.html
COPY style.css /usr/share/nginx/html/style.css
COPY script.js /usr/share/nginx/html/script.js

# Validate Nginx configuration during build
RUN nginx -t

# Document the application port
EXPOSE 80

# Monitor container health
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q -O - http://127.0.0.1/health | grep -qx OK || exit 1

# Start Nginx in the foreground
CMD ["nginx", "-g", "daemon off;"]