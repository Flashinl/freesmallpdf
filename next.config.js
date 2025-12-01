/** @type {import('next').NextConfig} */
const nextConfig = {
  // Mark pdfjs-dist as external to avoid bundling issues
  serverComponentsExternalPackages: ['pdfjs-dist', 'canvas'],
  
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        path: false,
        crypto: false,
        stream: false,
        util: false,
        canvas: false,
      };
    } else {
      // For server-side, also ignore canvas
      config.resolve.fallback = {
        ...config.resolve.fallback,
        canvas: false,
      };
    }
    
    // Ignore canvas module completely
    config.externals = config.externals || [];
    if (Array.isArray(config.externals)) {
      config.externals.push('canvas');
    } else if (typeof config.externals === 'function') {
      const originalExternals = config.externals;
      config.externals = (context, request, callback) => {
        if (request === 'canvas') {
          return callback(null, 'commonjs canvas');
        }
        return originalExternals(context, request, callback);
      };
    } else {
      config.externals = {
        ...config.externals,
        canvas: 'canvas',
      };
    }
    
    return config;
  },
};

module.exports = nextConfig;
