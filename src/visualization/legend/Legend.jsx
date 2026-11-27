import React from "react";
import "./Legend.css";
import i18n from "../../locales";
import { getLegendItems } from "./legendItems";

export default class Legend extends React.Component {

    renderItem = ({ key, role, symbol, color, borderColor, text }) => (
        <div className="leg-item" key={key}>
            {role && <div className="leg-item-role">{role}</div>}
            <div className="leg-item-symbol">
                {symbol === "line"
                    ? <div className="leg-item-symbol-line" style={{ backgroundColor: color }} />
                    : <div
                        className="leg-item-symbol-circle symbol-border"
                        style={{
                            backgroundColor: color,
                            ...(borderColor && { borderColor, borderWidth: 2 }),
                        }}
                    />}
            </div>
            <div className="leg-item-text">{text}</div>
        </div>
    );

    render() {
        const showIcons = Object.values(this.props.visualization.teTemplates).some(template => template.useIcon)

        return (
            <div className="legend visualization-overlay">
                    {getLegendItems(this.props).map(this.renderItem)}
                    {showIcons && <>
                        <div className="leg-item">
                            <div className="leg-item-symbol">
                                <div className="leg-item-symbol-circle">
                                    <img src="img/man.png" alt="man" width={15}/>
                                </div>
                            </div>
                            <div className="leg-item-text">
                                {i18n.t('Male')}
                            </div>
                        </div>
                        <div className="leg-item">
                            <div className="leg-item-symbol">
                                <div className="leg-item-symbol-circle">
                                    <img src="img/girl.png" alt="man" width={15}/>
                                </div>
                            </div>
                            <div className="leg-item-text">
                                {i18n.t('Female')}
                            </div>
                        </div>
                    </>}
            </div>
        )
    }
}
