import React from 'react';
import Control from './instruments/control.js';
import Sensing from './instruments/sensing.js';
import ButtonMaker from '../utilities/buttonMaker.js';

const Instruments = () => {

    const items = [
      {name: 'Control', slug: 'control', component:<Control />},
      {name: 'Sensing', slug: 'sensing', component:<Sensing />},
    ]
    
    return (
      <div>
      <ul>
      <ButtonMaker buttons={items}/>
      </ul>
      </div>
    )
  
  }


export default Instruments;
