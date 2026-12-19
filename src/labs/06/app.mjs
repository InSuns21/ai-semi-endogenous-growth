import {mountLab} from '../engine/ui.mjs';
import {regressionModel,tfpModel} from './model.mjs';
mountLab(document.getElementById('reg-lab'),regressionModel);
mountLab(document.getElementById('tfp-lab'),tfpModel);
