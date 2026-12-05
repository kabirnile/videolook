---
name: photo-frames
description: Bring in tilted cream photo frames and the sound that belongs to each one, together. Beside a person each frame slides in with its own short tone. In a collage the picture change has a whoosh and each side frame lands on a shutter. Use for photo frames, a polaroid stack, a frame collage entrance, or 相框, 相框出场, 斜相框, 拍立得, 相框拼接, 出场音效.
---

# Photo frames

一次出场是一件事：一张奶油色斜相框，加上它那一声。缺了相框或换了一声，都不是这个技能。声音文件在这个技能的 `sounds/` 里，拷进片子再用，不要另找一声来替。

## 人身边

人留在画面里，脸不被挡住。相框 176×112，奶油边 `outline: 7px solid #fff3df`，软阴影，左右交替倾斜大约 −6° 到 6°。左边的从左边滑入，右边的从右边滑入，大约 0.28 秒。字标在相框上，画在相框上面那一层，位置、大小、倾斜和相框一致，画面从字后面透出来。没有对应画面的格子留空，画成同样的奶油相框，不要造一张照片。

相框开始动的那一下，就是它的声音。按出场顺序用，用不到的跳过。这五个文件本身很轻，下面的音量才听得见，并且压在人声下面。

- 第 1 张：`sounds/price.wav`，音量 6
- 第 2 张：`sounds/moq.wav`，音量 10
- 第 3 张：`sounds/lead.wav`，音量 8
- 第 4 张：`sounds/quality.wav`，音量 6
- 第 5 张：`sounds/inspection.wav`，音量 1.6

## 拼贴

几张相框叠着滑入，像车间那一段。主画面换的时候斜向擦开，同时一声呼啸。旁边的相框从左、从右或从下抛进来，落到位置的那一下是快门。先落地的响一点，后落地的轻一点。主画面不配快门。

- 换画面，配主画面：`sounds/whoosh-short.m4a`。第一次进拼贴用整段，音量 0.4。后面每一次换画面裁成 `#t=0,0.24`，音量 0.22 到 0.25。
- 旁边相框落地：`sounds/camera-shutter.mp3`，裁成 `#t=0.035,0.2`。时间是这张相框的 `at` 加上动画延迟再加上动画时长（滑入大约 0.24 秒）。先落地的音量 0.22 到 0.24，后落地的 0.16。

## How

Read `film` first. Frames on screen together each take a track of their own, above the person and under the label page. Mute a frame whose own sound would fight the voice. The hit goes on a sound track at the time named above, and moves when the frame moves.

```html
<style>
.frame { object-fit: cover; outline: 7px solid #fff3df; box-shadow: 0 12px 21px #10161a9e; }
@keyframes inLeft { from { translate: -190px 0 } to { translate: 0 0 } }
@keyframes inRight { from { translate: 190px 0 } to { translate: 0 0 } }
@keyframes printFromLeft {
  from { opacity: 0; translate: -325px 100px; scale: .81 }
  78% { opacity: 1; translate: 13px -4px; scale: 1.025 }
  to { opacity: 1; translate: 0 0; scale: 1 }
}
@keyframes printFromRight {
  from { opacity: 0; translate: 330px 70px; scale: .82 }
  78% { opacity: 1; translate: -12px -4px; scale: 1.025 }
  to { opacity: 1; translate: 0 0; scale: 1 }
}
</style>
<video class="frame" src="assets/a.mp4#t=1,3" at="2.7" muted
  style="left:386px;top:378px;width:176px;height:112px;rotate:5deg;animation:inRight .28s cubic-bezier(.22,1,.36,1) both">
</video>
<audio src="assets/audio/frames/moq.wav" at="2.7" volume="10"></audio>
```

The label page is the stage size. Each label is a box of the frame's width and height, `rotate` matching the frame, transparent except the word along the bottom. Its place eases in with the frame over 0.28s inside `frame(t)`. An empty frame is that box filled cream, with the same border and shadow. A sign they asked to draw, such as a dollar, is drawn inside that frame.

On a 576×1024 talking-head, keep the face clear: left column near x=8, right column near x=380, from about the shoulders down. Look at the person before fixing the spots.

After it is in, `openfilm look` the moment every frame is on screen, and listen through each entrance. Say which frame is empty.

## With the person

What they point at is the only part to change. Their pictures first. When a frame has no picture, leave it empty and name it.
