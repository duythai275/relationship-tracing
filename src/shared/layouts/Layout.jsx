import { layoutStyles } from './Layout.styles'
import classNames from 'classnames'

const layoutBaseStyle = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#fff' }

export const Layout = ({ className, style, children }) => (
    <div className={classNames(className, 'layoutContainer')} style={{ ...layoutBaseStyle, ...style }}>
        <style jsx>{layoutStyles}</style>
        {children}
    </div>
)
