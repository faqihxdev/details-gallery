<script lang="ts">
  import type { Scene } from './photos';

  let { scene, name }: { scene: Scene; name: string } = $props();
</script>

<svg viewBox="0 0 120 110" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
  {#if scene === 'beach'}
    <path fill="#c4e4f1" d="M-60-60H180V52H-60Z" />
    <circle cx="26" cy="24" r="10" fill="#fff3cd" />
    <path fill="#4aa3bf" d="M-60 50H180V84H-60Z" />
    <path fill="#f2dfb3" d="M-60 78Q0 66 60 74T180 70V170H-60Z" />
    <path fill="none" stroke="#8a6a4a" stroke-width="2.4" stroke-linecap="round" d="M76 50L84 92" />
    <path fill="#e2674f" d="M50 58A27 27 0 0 1 102 47Z" />
    <path fill="#ffffff" d="M66 54.6Q68 38 73 30.6Q82 36 86 50.4Z" />
  {:else if scene === 'roofs'}
    <path fill="#fbe6cd" d="M-60-60H180V170H-60Z" />
    <path fill="#f7f1e6" d="M-60 52H22V170H-60ZM86 46H180V170H86Z" />
    <path fill="#efc4b4" d="M22 64H86V170H22Z" />
    <path fill="#cf6a47" d="M-60 52L-6 30L30 52ZM80 46L122 24L180 46ZM14 64L54 40L94 64Z" />
    <path fill="#5b7488" d="M34 76H46V94H34ZM62 76H74V94H62ZM-2 64H9V80H-2ZM98 58H109V74H98ZM98 86H109V102H98Z" />
  {:else if scene === 'castle'}
    <path fill="#cfe6f3" d="M-60-60H180V170H-60Z" />
    <path fill="#a9cba0" d="M-60 86Q10 50 62 60T180 82V170H-60Z" />
    <path fill="#d9c9ab" d="M30 66V34H35V39H40V34H45V39H50V34H55V46H72V26H77V31H82V26H87V31H92V26H97V68Z" />
    <path fill="#6f6250" d="M58 68V60A6 6 0 0 1 70 60V68ZM82 40H87V49H82ZM40 47H45V55H40Z" />
    <path fill="#6da36c" d="M-60 104Q20 70 70 82T180 92V170H-60Z" />
  {:else if scene === 'bridge'}
    <path fill="#ffdcb8" d="M-60-60H180V74H-60Z" />
    <circle cx="60" cy="58" r="14" fill="#fff4dc" />
    <path fill="#c99d9a" d="M-60 74V64Q-10 54 34 66T120 62T180 66V74Z" />
    <path fill="#6f9fb8" d="M-60 74H180V170H-60Z" />
    <path fill="none" stroke="#c5412f" stroke-width="2" d="M-60 20Q-22 60 24 22Q60 84 96 22Q142 60 180 20M36 41V62M48 53V62M72 53V62M84 41V62M12 32V62M108 32V62" />
    <path fill="#c5412f" d="M-60 61H180V66H-60ZM20 18H28V84H20ZM92 18H100V84H92Z" />
  {:else}
    <path fill="#d9ebf3" d="M-60-60H180V170H-60Z" />
    <path fill="#f0d9c4" d="M-60 14H30V94H-60Z" />
    <path fill="#e6b9a6" d="M30 4H180V94H30Z" />
    <path fill="#f7f1e6" d="M-4 26H10V46H-4ZM106 18H120V40H106Z" />
    <path fill="#b9bdc4" d="M-60 90H180V170H-60Z" />
    <path fill="none" stroke="#7d838c" stroke-width="2" d="M-60 101H180M60 20L74 8" />
    <path fill="#f4f1e6" d="M22 26Q22 20 28 20H92Q98 20 98 26V60H22Z" />
    <path fill="#f3bd2e" d="M18 27H102V32H18ZM22 58H98V86Q98 91 93 91H27Q22 91 22 86Z" />
    <path fill="#46606f" d="M28 36H46V56H28ZM51 36H69V56H51ZM74 36H92V56H74Z" />
    <path fill="#ffffff" d="M22 68H98V71H22Z" />
    <circle cx="38" cy="93" r="7" fill="#3b424a" />
    <circle cx="82" cy="93" r="7" fill="#3b424a" />
  {/if}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
  }
</style>
