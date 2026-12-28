import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {CatStage} from '../../src/three/CatStage';
import {KIDS_ADVENTURES,kidsPoseProgress,kidsCamera} from '../../src/data/kidsAdventures';
import '../../src/index.css';
const words=KIDS_ADVENTURES.flatMap(a=>a.words);
function Render(){const [selected,set]=useState(words[0]); (window as any).renderKidsScene=(id:string)=>set(words.find(w=>w.id===id)!); (window as any).kidsSceneIds=words.map(w=>w.id);return <div id="render" style={{width:640,height:480,background:'#f4f7f5'}}><CatStage hideStatusDecor cameraAngle={kidsCamera(selected)} staticSceneMode reducedMotion staticPreviewProgress={kidsPoseProgress(selected)} groundedInitialFrame key={selected.id} scene={selected.scene} frameless hideActionLabel hideTopLabel hideBottomCaption/></div>}
createRoot(document.getElementById('root')!).render(<Render/>);
