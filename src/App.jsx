import React from 'react'
import {HashRouter, Switch, Route, Redirect} from "react-router-dom";
import { StartPage } from "./pages/StartPage.jsx";
import { VisualizationPage } from './pages/VisualizationPage.jsx';
import { ConfigurationPage } from './pages/ConfigurationPage.jsx';

import './App.css'
import './locales'

const ContactTracingApp = () => {
    return (
        <HashRouter>
            <Switch>
                <Route path="/" exact={true} component={StartPage}/>
                <Route path="/new" exact={true}>
                    <ConfigurationPage />
                </Route>
                <Route path="/visualization/:id" exact={true}>
                    <VisualizationPage />
                </Route>
                <Route path="/visualization/:id/edit" exact={true}>
                    <ConfigurationPage />
                </Route>
                <Redirect to="/" />
            </Switch>
        </HashRouter>
    )
};

export default ContactTracingApp