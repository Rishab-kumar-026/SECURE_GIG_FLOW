/**
 * Production-level module loader with comprehensive error handling
 * Ensures all imports work correctly with both ts-node-dev and compiled JavaScript
 */

import { logger } from '../config/logger';

/**
 * Safe module loader that works with both TypeScript and JavaScript environments
 */
export class ModuleLoader {
  private static loadedModules = new Map<string, any>();

  /**
   * Load a module with error handling and caching
   */
  static async loadModule<T = any>(
    modulePath: string, 
    exportName?: string,
    fallbackPaths?: string[]
  ): Promise<T> {
    const cacheKey = `${modulePath}:${exportName || 'default'}`;
    
    // Return cached module if available
    if (this.loadedModules.has(cacheKey)) {
      return this.loadedModules.get(cacheKey);
    }

    const pathsToTry = [modulePath, ...(fallbackPaths || [])];
    let lastError: Error | null = null;

    for (const path of pathsToTry) {
      try {
        logger.debug(`Attempting to load module: ${path}`);
        
        // Try dynamic import first (works with both TS and JS)
        let module: any;
        try {
          module = await import(path);
        } catch (importError) {
          // Fallback to require for CommonJS compatibility
          module = require(path);
        }

        // Extract the requested export
        let exportedValue: T;
        if (exportName) {
          exportedValue = module[exportName];
          if (!exportedValue && module.default && module.default[exportName]) {
            exportedValue = module.default[exportName];
          }
        } else {
          exportedValue = module.default || module;
        }

        if (!exportedValue) {
          throw new Error(`Export '${exportName || 'default'}' not found in module ${path}`);
        }

        // Cache the loaded module
        this.loadedModules.set(cacheKey, exportedValue);
        
        logger.debug(`Successfully loaded module: ${path}`);
        return exportedValue;

      } catch (error: any) {
        lastError = error;
        logger.debug(`Failed to load module ${path}: ${error.message}`);
        continue;
      }
    }

    // If all paths failed, throw the last error
    const errorMessage = `Failed to load module '${modulePath}' with export '${exportName || 'default'}'. Last error: ${lastError?.message}`;
    logger.error(errorMessage, { modulePath, exportName, fallbackPaths });
    throw new Error(errorMessage);
  }

  /**
   * Load multiple modules in parallel
   */
  static async loadModules<T = any>(
    modules: Array<{ path: string; export?: string; fallbackPaths?: string[] }>
  ): Promise<T[]> {
    const promises = modules.map(({ path, export: exportName, fallbackPaths }) =>
      this.loadModule<T>(path, exportName, fallbackPaths)
    );

    try {
      return await Promise.all(promises);
    } catch (error) {
      logger.error('Failed to load one or more modules', { modules, error });
      throw error;
    }
  }

  /**
   * Clear module cache (useful for testing)
   */
  static clearCache(): void {
    this.loadedModules.clear();
    logger.debug('Module cache cleared');
  }

  /**
   * Get cache statistics
   */
  static getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.loadedModules.size,
      keys: Array.from(this.loadedModules.keys())
    };
  }
}

/**
 * Convenience function for loading a single module
 */
export const loadModule = <T = any>(
  modulePath: string,
  exportName?: string,
  fallbackPaths?: string[]
): Promise<T> => {
  return ModuleLoader.loadModule<T>(modulePath, exportName, fallbackPaths);
};

/**
 * Type-safe model loader specifically for database models
 */
export const loadModel = async <T = any>(modelName: string): Promise<T> => {
  const modelPaths = [
    `../db/models/${modelName}`,
    `./db/models/${modelName}`,
    `../db/models/${modelName}.ts`,
    `./db/models/${modelName}.ts`
  ];

  try {
    return await ModuleLoader.loadModule<T>(
      `../db/models/${modelName}`,
      modelName,
      modelPaths
    );
  } catch (error) {
    // Try loading from centralized index
    try {
      return await ModuleLoader.loadModule<T>('../db/models', modelName);
    } catch (indexError) {
      logger.error(`Failed to load model ${modelName}`, { error, indexError });
      throw new Error(`Model '${modelName}' not found. Check that src/db/models/${modelName}.ts exists and exports '${modelName}'`);
    }
  }
};
