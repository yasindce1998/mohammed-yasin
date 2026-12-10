// Single entry point for the vendored three.js build. The CSP forbids inline
// scripts, so an import map cannot be used; every module imports from here.
export * from '/vendor/three@0.170.0/three.module.min.js';
