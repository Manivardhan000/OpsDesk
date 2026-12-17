export function errorHandler(err,_req,res,next) {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.parse.failed') return res.status(400).json({message:'Malformed JSON.'});
  if (err.type === 'entity.too.large') return res.status(413).json({message:'Request is too large.'});
  if (err.name === 'ValidationError') return res.status(400).json({message:'Incident validation failed.'});
  if (err.name === 'VersionError') return res.status(409).json({message:'This incident changed while you were saving. Reopen it to load the latest version before trying again.'});
  if (err.status && err.status >= 400 && err.status < 500) return res.status(err.status).json({message:err.message});
  console.error(err.name, err.message);
  return res.status(500).json({message:'Unexpected server error. Please try again.'});
}
