import { inspect } from '../src/inspect.js'

try {
  try { process.loadEnvFile() }
  catch (error) { if (error.code !== 'ENOENT') throw error }
  console.log(await inspect(process.argv.slice(2), process.env))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
