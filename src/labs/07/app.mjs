import {mountLab} from '../engine/ui.mjs';
import {networkModel,adoptionModel,demandModel} from './model.mjs';
mountLab(document.getElementById('network-lab'),networkModel);
mountLab(document.getElementById('adoption-lab'),adoptionModel);
mountLab(document.getElementById('demand-lab'),demandModel);
