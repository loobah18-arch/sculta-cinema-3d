export const CASE_DATA = {
  title: '1990 Midnight Museum Heist',
  subtitle: 'DUTCH ROOM · BOSTON',
  voice: 'en-US-AndrewNeural',
  photos: [
    { id: 'empty_frames', file: 'File:Empty Frames at Isabella Stewart Gardner Museum.jpg', caption: 'Empty Frames (Boston)', credit: 'Public domain · Wikimedia Commons' },
    { id: 'rembrandt', file: 'File:Rembrandt Christ in the Storm on the Lake of Galilee.jpg', caption: 'Rembrandt · 1633', credit: 'Public domain · Wikimedia Commons' },
    { id: 'vermeer', file: 'File:Vermeer The Concert.jpg', caption: 'Vermeer · c. 1664', credit: 'Public domain · Wikimedia Commons' },
    { id: 'rembrandt_frame', file: 'File:The stolen Rembrandt frames.jpg', caption: 'Cut From Stretcher', credit: 'Public domain · Wikimedia Commons' },
  ],
  shots: [
    { line: 'In 1990, two men in fake police badges slipped into this silent Boston gallery.', cam: 'gallery_establish', focus: 'badge', spot: 'center' },
    { line: 'Minutes later, both night guards lay cuffed beneath the Dutch Room stairs.', cam: 'pedestal_cuffs', focus: 'handcuffs', spot: 'center' },
    { line: 'They switched off the alarm log and rolled the security tape quiet.', cam: 'pedestal_tape', focus: 'tape_deck', spot: 'center' },
    { line: 'With eighty-one minutes alone, they walked straight to Rembrandt’s only seascape.', cam: 'rembrandt_glide', focus: 'rembrandt', spot: 'left' },
    { line: 'They sliced the canvas cleanly from its frame and left the gold border.', cam: 'frame_macro', focus: 'rembrandt_frame', spot: 'back' },
    { line: 'Across the room, Vermeer’s The Concert vanished in seconds.', cam: 'vermeer_push', focus: 'vermeer', spot: 'right' },
    { line: 'Thirteen priceless works disappeared — worth five hundred million dollars today.', cam: 'pedestal_orbit', focus: 'magnifier', spot: 'center' },
    { line: 'Investigators still offer ten million dollars for a single real lead.', cam: 'flash_sweep', focus: 'badge', spot: 'center' },
    { line: 'Every spotlight still shines on empty frames waiting for the truth.', cam: 'empty_pullback', focus: 'empty_frames', spot: 'back' },
  ],
};
