const iframe = new iFrame()

iframe.on('UpdateData', () => {
  const video = [...document.querySelectorAll<HTMLVideoElement>('video')]
    .find(v => !Number.isNaN(v.duration) && v.duration > 0)

  if (!video)
    return

  iframe.send({
    video: {
      currentTime: video.currentTime,
      duration: video.duration,
      paused: video.paused,
      ended: video.ended,
    },
  })
})
