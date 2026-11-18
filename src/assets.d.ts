declare module '*?url' {
  const url: string
  export default url
}
declare module '*?raw' {
  const text: string
  export default text
}

declare module '*?inline' {
  const data: string
  export default data
}

declare module '*?url&inline' {
  const data: string
  export default data
}

declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}

declare module '*.css' {}
