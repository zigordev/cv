export function Targets() {
  return (
    <>
      <div id="experience" tabIndex={-1} style={{ blockSize: '1200px' }} />
      <div id="projects-notifications" tabIndex={-1} style={{ blockSize: '1200px' }} />
      <div id="contact" tabIndex={-1} style={{ blockSize: '1200px' }} />
    </>
  );
}

export function startingWith(text: string): RegExp {
  return new RegExp(`^${text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')}`);
}
